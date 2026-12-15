/**
 * Owner answers 2026-12-15 (tap choices in chat), fixer SB: the Safety lab's
 * inspector ENGINE and the inspector / final-assessment PAGES. Each pin names
 * its question id from Downloads/2026-12-14_GROUNDING_SAFETY_AUDIT_QUESTIONS.
 *
 *   B2  an EMERGENCY hazard (festival thunder, festival heat-stroke) is
 *       addressed only with the Emergency decision, in practice and in the
 *       final inspection; the debrief says so in plain words.
 *   B3  the debrief's pass-rule line says "every other hazard" (rule unchanged).
 *   B5  final test Part 1: a NOT PASSED attempt shows only the student's own
 *       picks, each wrong one explained; no right choice marked, no rationale.
 *       A passed attempt keeps the full result. TAKE THE DECISIONS AGAIN is clean.
 *   F3 + B6  work in progress is kept for the VISIT (Lesson 15 practice
 *       answers, an inspection in progress, Part 1 of the final test): memory
 *       only, never a pass, gone with START OVER / START AGAIN, a sign-out, and
 *       the lab screen itself.
 *   C1  NOT implemented (the owner approves the must-have list first): one
 *       fitting control still addresses a hazard.
 *
 * Source is read with line endings normalised (Windows checkouts are CRLF).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const S = '../src/screens/lab/safety/';
const SP = 'src/screens/lab/safety/';
type AnyRec = Record<string, any>;
const { ENVIRONMENTS, INSPECT_VARIANTS, ASSESSMENT } = await import(`${S}data/index.ts`);
const I = await import(`${S}engine/inspection.ts`);
const A = await import(`${S}engine/assessment.ts`);
const { createSafetySession } = await import(`${S}engine/sessionUnits.ts`);
const { ASSESSMENT_UNIT, FINAL_INSPECTION_UNIT } = await import(`${S}units.ts`);

const WORKBENCH = read(`${SP}pages/InspectorWorkbench.tsx`);
const PAGE15 = read(`${SP}pages/SafetyInspectorPage.tsx`);
const PAGE18 = read(`${SP}pages/SafetyAssessmentPage.tsx`);
const HOOK = read(`${SP}pages/useKeptWork.ts`);
const SESSION = read(`${SP}engine/sessionUnits.ts`);
const SCREEN = read(`${SP}SafetyLabScreen.tsx`);

const env = (id: string): AnyRec => ENVIRONMENTS.find((e: AnyRec) => e.id === id);
const festival = env('festival');
const obj = (e: AnyRec, id: string): AnyRec => e.objects.find((o: AnyRec) => o.id === id);
const valid = (o: AnyRec): string[] => o.controls.filter((c: AnyRec) => c.valid).map((c: AnyRec) => c.id);
/** The record of a student who does everything that fits one object, with `decision` as the decision. */
const rec = (o: AnyRec, decision: string | undefined = o.decision): AnyRec =>
  o.hazard ? { inspected: true, classification: 'hazard', exposed: o.exposed, severity: o.severity, controls: valid(o), decision } : { inspected: true, classification: 'no_hazard', controls: [], decision: 'proceed' };
/** Every object of a set handled as fits, except the ones named in `over` (object id → decision). */
const records = (objects: AnyRec[], over: Record<string, string> = {}): AnyRec => Object.fromEntries(objects.map((o) => [o.id, rec(o, over[o.id] ?? o.decision)]));

describe('owner answers 2026-12-15 · SB · B2: an emergency hazard needs the Emergency decision', () => {
  it('today the emergency hazards are the festival’s thunder and heat-stroke, and both are critical', () => {
    const all = (ENVIRONMENTS as AnyRec[]).flatMap((e) => e.objects.filter((o: AnyRec) => I.needsEmergencyDecision(o)).map((o: AnyRec) => `${e.id}/${o.id}`));
    assert.deepEqual(all, ['festival/thunder', 'festival/heat']);
    assert.equal(obj(festival, 'thunder').label, 'Thunder to the west');
    assert.equal(obj(festival, 'heat').label, 'Stagehand in the sun');
    assert.equal(obj(festival, 'thunder').critical, true);
    assert.equal(obj(festival, 'heat').critical, true);
    // a normal item is never an emergency hazard, whatever its decision field says
    assert.equal(I.needsEmergencyDecision({ ...obj(festival, 'water_station'), decision: 'emergency' }), false);
  });

  for (const id of ['thunder', 'heat']) {
    it(`festival ${id}: every fitting control with Correct or Hold is NOT addressed; with Emergency it is`, () => {
      const o = obj(festival, id);
      for (const d of ['correct', 'hold']) {
        const out = I.evaluateObject(o, rec(o, d));
        assert.equal(out.ok, false, `${id} recorded as ${d}`);
        assert.equal(out.reason, 'decision_not_emergency');
        assert.equal(out.state, 'not_addressed');
        assert.equal(out.fails, true, 'a critical hazard not addressed stops the inspection');
        assert.equal(out.pending, false);
        assert.equal(I.stopsWork(o, rec(o, d)), true, 'guided practice shows STOP WORK');
        assert.equal(I.simWordsFor(out), 'Not addressed');
      }
      const good = I.evaluateObject(o, rec(o, 'emergency'));
      assert.equal(good.ok, true);
      assert.equal(good.reason, undefined);
      assert.equal(good.state, 'addressed');
      assert.equal(good.fails, false);
    });
  }

  it('the earlier reasons still come first: Proceed, no decision, an unsafe control', () => {
    const o = obj(festival, 'thunder');
    assert.equal(I.evaluateObject(o, rec(o, 'proceed')).reason, 'decision_proceed');
    assert.equal(I.evaluateObject(o, { ...rec(o), decision: undefined }).reason, 'no_decision');
    assert.equal(I.evaluateObject(o, { ...rec(o, 'emergency'), controls: [...valid(o), 'under_stage'] }).reason, 'unsafe_control');
    assert.equal(I.evaluateObject(o, { ...rec(o, 'emergency'), controls: [] }).reason, 'no_valid_control');
  });

  it('the debrief says it in plain words, and both places that explain a miss print the reason', () => {
    assert.equal(I.MISS_WORDS.decision_not_emergency, 'This hazard is an emergency. Only the Emergency decision addresses it, and a different decision was recorded.');
    // the guided sheet (STOP WORK box and the plain miss line) and the debrief's TO REVIEW item
    assert.match(WORKBENCH, /<Text style=\{cardStyles\.stopText\}>\{out\.reason \? MISS_WORDS\[out\.reason\] : ''\}<\/Text>/);
    assert.match(WORKBENCH, /\{`\$\{MISS_WORDS\[out\.reason\]\} \$\{obj\.debrief\}`\}/);
    assert.match(WORKBENCH, /\{out\.reason \? <Text style=\{styles\.reviewLine\}>\{MISS_WORDS\[out\.reason\]\}<\/Text> : null\}/);
    // guided practice also names the decision that fits
    assert.match(I.sceneFactsLine(obj(festival, 'thunder')), /the one that fits here is “Emergency”\.$/);
    assert.match(I.sceneFactsLine(obj(festival, 'heat')), /the one that fits here is “Emergency”\.$/);
  });

  it('PRACTICE: the whole festival site passes with Emergency on both, and fails with Correct or Hold on either', () => {
    const objects = I.inspectionObjects(festival);
    assert.equal(I.evaluateInspection(festival, records(objects)).passed, true);
    for (const id of ['thunder', 'heat']) {
      for (const d of ['correct', 'hold']) {
        const r = I.evaluateInspection(festival, records(objects, { [id]: d }));
        assert.equal(r.passed, false, `${id} as ${d}`);
        assert.deepEqual(r.missedCritical, [id]);
        assert.deepEqual(r.missed, [id]);
        assert.deepEqual(r.unsafeOnCritical, []);
      }
    }
  });

  it('THE FINAL INSPECTION: every festival version fails when its emergency hazard is recorded as Correct or Hold', () => {
    const versions = (INSPECT_VARIANTS as AnyRec[]).filter((v) => v.env === 'festival');
    assert.deepEqual(versions.map((v) => v.id), ['festival_a', 'festival_b']);
    let n = 0;
    for (const v of versions) {
      const objects = I.inspectionObjects(festival, v.objectIds);
      const fi = { variant: v, env: festival };
      assert.equal(A.evaluateFinalInspection(fi, records(objects)).passed, true, `${v.id} as fits`);
      for (const o of objects.filter((x: AnyRec) => I.needsEmergencyDecision(x))) {
        for (const d of ['correct', 'hold']) {
          const r = A.evaluateFinalInspection(fi, records(objects, { [o.id]: d }));
          assert.equal(r.passed, false, `${v.id}: ${o.id} as ${d}`);
          assert.deepEqual(r.missedCritical, [o.id]);
          // a failed final inspection banks nothing
          assert.deepEqual(A.recordAssessmentPass(new Set(), { inspection: r }).added, []);
          n++;
        }
      }
    }
    assert.equal(n, 6, 'festival_a has thunder and heat, festival_b has heat');
  });

  it('nothing else changed: a hazard whose fitting decision is Correct or Hold is addressed by any decision except Proceed', () => {
    let n = 0;
    for (const e of ENVIRONMENTS as AnyRec[]) {
      for (const o of e.objects.filter((x: AnyRec) => x.hazard && !I.needsEmergencyDecision(x))) {
        assert.notEqual(o.decision, 'proceed', `${e.id}/${o.id}`);
        for (const d of ['correct', 'hold', 'emergency']) assert.equal(I.evaluateObject(o, rec(o, d)).ok, true, `${e.id}/${o.id} as ${d}`);
        assert.equal(I.evaluateObject(o, rec(o, 'proceed')).ok, false);
        n++;
      }
    }
    assert.ok(n > 20, `${n} hazards checked`);
  });

  it('every site and every final version can still be passed by doing what fits', () => {
    for (const e of ENVIRONMENTS as AnyRec[]) assert.equal(I.evaluateInspection(e, records(I.inspectionObjects(e))).passed, true, e.id);
    for (const v of INSPECT_VARIANTS as AnyRec[]) {
      const objects = I.inspectionObjects(env(v.env), v.objectIds);
      assert.equal(I.evaluateInspection(env(v.env), records(objects), v.objectIds).passed, true, v.id);
    }
  });

  it('C1 is NOT implemented: one fitting control still addresses a hazard (the must-have list waits for the owner)', () => {
    const o = obj(festival, 'thunder');
    assert.equal(valid(o).length, 2);
    assert.equal(I.evaluateObject(o, { ...rec(o, 'emergency'), controls: [valid(o)[0]] }).ok, true);
  });
});

describe('owner answers 2026-12-15 · SB · B3: the debrief says "every other hazard"', () => {
  it('the line, word for word', () => {
    assert.equal(I.otherHazardsLine({ total: 3, addressed: 2, needed: 3 }), 'Other hazards addressed: 2. A pass needs every other hazard addressed as well.');
    assert.equal(I.otherHazardsLine({ total: 1, addressed: 1, needed: 1 }), 'Other hazards addressed: 1. A pass needs every other hazard addressed as well.');
  });
  it('it is true for every site and every final version, and the rule was not changed', () => {
    assert.equal(I.NON_CRITICAL_SHARE, 0.8);
    let n = 0;
    const check = (name: string, e: AnyRec, ids?: string[]) => {
      const r = I.evaluateInspection(e, {}, ids);
      assert.equal(r.nonCritical.needed, r.nonCritical.total, name);
      if (r.nonCritical.total > 0) assert.match(I.otherHazardsLine(r.nonCritical), /A pass needs every other hazard addressed as well\.$/, name);
      n++;
    };
    for (const e of ENVIRONMENTS as AnyRec[]) check(e.id, e);
    for (const v of INSPECT_VARIANTS as AnyRec[]) check(v.id, env(v.env), v.objectIds);
    assert.ok(n >= 8 + 19, `${n} plans checked`);
  });
  it('a set large enough for the unchanged rule to allow a miss would state the real number, never a false "every"', () => {
    assert.equal(I.neededNonCritical(5), 4);
    assert.equal(I.otherHazardsLine({ total: 5, addressed: 4, needed: 4 }), 'Other hazards addressed: 4. A pass needs at least 4.');
  });
  it('the debrief prints that line and no longer builds "at least N" itself', () => {
    assert.match(WORKBENCH, /\{result\.nonCritical\.total > 0 \? <Text style=\{styles\.verdictLine\}>\{otherHazardsLine\(result\.nonCritical\)\}<\/Text> : null\}/);
    assert.ok(!WORKBENCH.includes('A pass needs at least'));
    // Part 1's own rule really is "at least 15": that line stays
    assert.ok(PAGE18.includes('`Correct decisions: ${result.correct}. A pass needs at least ${ASSESSMENT_PASS_MIN_CORRECT}.`'));
  });
});

describe('owner answers 2026-12-15 · SB · B5: a not-passed Part 1 result shows only the student’s own picks', () => {
  const allRight = (): Record<string, string> => Object.fromEntries((ASSESSMENT as AnyRec[]).map((i) => [i.id, i.correctId]));
  const wrongChoice = (item: AnyRec): string => item.choices.find((c: AnyRec) => c.id !== item.correctId).id;
  /** What each choice of each item shows for these answers. */
  const shown = (answers: Record<string, string>) => {
    const result = A.evaluateDecisions(answers);
    const rows: { item: string; choice: string; right: boolean; selected: boolean; tone: string; verdict: string }[] = [];
    for (const item of ASSESSMENT as AnyRec[]) {
      for (const c of item.choices as AnyRec[]) {
        const p = { passed: result.passed, selected: answers[item.id] === c.id, isRightChoice: c.id === item.correctId, stops: !!item.critical || !!c.dangerous };
        rows.push({ item: item.id, choice: c.id, right: p.isRightChoice, selected: p.selected, tone: A.scoredTone(p), verdict: A.scoredVerdict(p) });
      }
    }
    return { result, rows };
  };

  it('STOPPED (one critical decision wrong): no choice the student did not pick is marked, on any of the 18 items', () => {
    const critical = (ASSESSMENT as AnyRec[]).find((i) => i.critical);
    const { result, rows } = shown({ ...allRight(), [critical.id]: wrongChoice(critical) });
    assert.equal(result.passed, false);
    assert.deepEqual(result.wrongCritical, [critical.id]);
    for (const r of rows.filter((x) => !x.selected)) {
      assert.equal(r.tone, 'idle', `${r.item}/${r.choice}`);
      assert.equal(r.verdict, '', `${r.item}/${r.choice}`);
    }
    // the right choice of the missed item is one of those: not marked, not spoken
    const hidden = rows.find((x) => x.item === critical.id && x.right)!;
    assert.equal(hidden.selected, false);
    assert.equal(hidden.tone, 'idle');
    // the student's own picks are marked for what they are
    const own = rows.filter((x) => x.selected);
    assert.equal(own.length, 18);
    assert.equal(own.filter((x) => x.tone === 'right').length, 17);
    assert.deepEqual(own.filter((x) => x.tone !== 'right').map((x) => [x.item, x.tone, x.verdict]), [[critical.id, 'stop', '. Your answer, not correct.']]);
    assert.ok(own.filter((x) => x.right).every((x) => x.verdict === '. Your answer, correct.'));
    assert.ok(!rows.some((x) => x.verdict === '. The correct decision.'), '"The correct decision" is never spoken on a not-passed attempt');
    assert.equal(A.rationaleShown(result), false, 'the rationale names the right choice');
  });

  it('NOT PASSED on the score alone (every critical right, four others wrong): the same', () => {
    const others = (ASSESSMENT as AnyRec[]).filter((i) => !i.critical).slice(0, 4);
    const answers = allRight();
    for (const i of others) answers[i.id] = wrongChoice(i);
    const { result, rows } = shown(answers);
    assert.equal(result.correct, 14);
    assert.equal(result.criticalAllCorrect, true);
    assert.equal(result.passed, false);
    assert.ok(rows.filter((x) => !x.selected).every((x) => x.tone === 'idle' && x.verdict === ''));
    assert.equal(rows.filter((x) => x.selected && x.tone !== 'right').length, 4);
    assert.equal(A.rationaleShown(result), false);
  });

  it('PASSED with a miss keeps today’s result: the right choice marked on every item, the rationale printed', () => {
    const other = (ASSESSMENT as AnyRec[]).find((i) => !i.critical);
    const { result, rows } = shown({ ...allRight(), [other.id]: wrongChoice(other) });
    assert.equal(result.passed, true);
    assert.equal(rows.filter((x) => x.right && x.tone === 'right' && x.verdict === '. The correct decision.').length, 18);
    const miss = rows.find((x) => x.item === other.id && x.selected)!;
    assert.notEqual(miss.tone, 'right');
    assert.equal(miss.verdict, '. Your answer, not correct.');
    assert.equal(A.rationaleShown(result), true);
    // a passed attempt is exactly what the page drew before B5
    for (const r of rows) {
      const item = (ASSESSMENT as AnyRec[]).find((i) => i.id === r.item);
      const c = item.choices.find((x: AnyRec) => x.id === r.choice);
      const before = r.right ? 'right' : r.selected ? (item.critical || c.dangerous ? 'stop' : 'wrong') : 'idle';
      assert.equal(r.tone, before, `${r.item}/${r.choice}`);
    }
  });

  it('the page draws from those rules: the tone, the spoken verdict, the rationale and the own-picks line', () => {
    assert.ok(PAGE18.includes("const tone = scored ? scoredTone({ passed, selected: sel, isRightChoice, stops: item.critical || !!c.dangerous }) : sel ? 'sel' : 'idle';"));
    assert.ok(PAGE18.includes("const verdict = scored ? scoredVerdict({ passed, selected: sel, isRightChoice }) : '';"));
    assert.ok(PAGE18.includes('const passed = !!result?.passed;'));
    assert.match(PAGE18, /\{rationaleShown\(result\) \? \(\s*<Text style=\{styles\.reviewLine\}>\s*<Text style=\{styles\.reviewLabel\}>The reason: <\/Text>\s*\{item\.rationale\}/);
    assert.equal((PAGE18.match(/item\.rationale/g) ?? []).length, 2, 'the rationale is printed in two places only: under a right pick, and in a passed result');
    assert.match(PAGE18, /\{scored && right \? <Text style=\{\[cardStyles\.why, cardStyles\.whyRight, \{ paddingLeft: 0 \}\]\}>\{item\.rationale\}<\/Text> : null\}/);
    assert.equal(A.OWN_PICKS_LINE, 'This result shows only your own answers. Each answer that is not correct is explained below, with the lesson that teaches it.');
    assert.match(PAGE18, /: <Text style=\{styles\.verdictLine\}>\{OWN_PICKS_LINE\}<\/Text>\}/);
    // each wrong pick is still explained with the choice's own reason, and its lesson
    assert.match(PAGE18, /\{pick \? <Text style=\{\[styles\.reviewLine, [^\]]+\]\}>\{pick\.why\}<\/Text> : null\}/);
  });

  it('every wrong choice has its own explanation to show', () => {
    for (const item of ASSESSMENT as AnyRec[]) for (const c of item.choices as AnyRec[]) if (c.id !== item.correctId) assert.ok(typeof c.why === 'string' && c.why.length > 20, `${item.id}/${c.id}`);
  });

  it('TAKE THE DECISIONS AGAIN starts clean: no answer, no result, no "still open" list, a new attempt', () => {
    const body = PAGE18.slice(PAGE18.indexOf('const retake = () => {'), PAGE18.indexOf('const startFinal = () => {'));
    assert.match(body, /setAnswers\(\{\}\);\s*setResult\(null\);\s*setMissing\(\[\]\);\s*setAttempt\(\(n\) => n \+ 1\);/);
    // the same calls clear what is kept for the visit, because the kept state writes through
    assert.match(HOOK, /if \(key\) session\?\.keep\(key, v\);/);
  });
});

describe('owner answers 2026-12-15 · SB · F3 + B6: work in progress is kept for the visit', () => {
  it('the session keeps work by name and gives it back', () => {
    const s = createSafetySession();
    assert.equal(s.kept('l15/answers'), undefined);
    s.keep('l15/answers', { p1: ['a', 'b'] });
    s.keep('final/result', null);
    assert.deepEqual(s.kept('l15/answers'), { p1: ['a', 'b'] });
    assert.equal(s.kept('final/result'), null);
    s.keep('l15/answers', { p1: ['a', 'b', 'c'] });
    assert.deepEqual(s.kept('l15/answers'), { p1: ['a', 'b', 'c'] });
  });

  it('kept work is never a pass', () => {
    const s = createSafetySession();
    s.keep('final/result', { passed: true });
    s.keep(ASSESSMENT_UNIT, true);
    s.keep(FINAL_INSPECTION_UNIT, true);
    assert.equal(s.units().size, 0);
    assert.equal(A.assessmentPassed(s.units()), false);
  });

  it('START AGAIN drops one name and everything under it, nothing else, and never a pass', () => {
    const s = createSafetySession();
    s.bank(['inspect_studio']);
    s.keep('l15/inspection/records', { a: {} });
    s.keep('l15/inspection/result', { passed: false });
    s.keep('l15/inspectionNotes', 1);
    s.keep('l15/answers', { p1: ['a'] });
    s.keep('final/inspection/records', { b: {} });
    s.drop('l15/inspection');
    assert.equal(s.kept('l15/inspection/records'), undefined);
    assert.equal(s.kept('l15/inspection/result'), undefined);
    assert.equal(s.kept('l15/inspectionNotes'), 1, 'a name that only starts the same way stays');
    assert.deepEqual(s.kept('l15/answers'), { p1: ['a'] });
    assert.deepEqual(s.kept('final/inspection/records'), { b: {} });
    assert.deepEqual([...s.units()], ['inspect_studio']);
  });

  it('START OVER empties the work with the passes', () => {
    const s = createSafetySession();
    s.bank([ASSESSMENT_UNIT]);
    s.keep('final/answers', { F01: 'b_hold' });
    s.reset();
    assert.equal(s.kept('final/answers'), undefined);
    assert.equal(s.units().size, 0);
  });

  it('a sign-out or a change of account empties it: the next person never inherits work', () => {
    let epoch = 1;
    const s = createSafetySession(() => epoch);
    s.keep('final/answers', { F01: 'b_hold' });
    assert.deepEqual(s.kept('final/answers'), { F01: 'b_hold' });
    epoch = 2;
    assert.equal(s.kept('final/answers'), undefined);
    s.keep('l15/site', 'studio');
    epoch = 3;
    s.drop('nothing');
    assert.equal(s.kept('l15/site'), undefined);
  });

  it('memory only: no storage, no server, no credit in the session or the hook', () => {
    for (const [name, src] of [['sessionUnits.ts', SESSION], ['useKeptWork.ts', HOOK]] as const) {
      const code = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
      assert.doesNotMatch(code, /createLocalStore|AsyncStorage|SecureStore|localStorage|sessionStorage|supabase|fetch\(|recordLab|credit/i, name);
    }
    assert.doesNotMatch(SESSION, /^import /m, 'the session engine imports nothing');
    assert.deepEqual([...HOOK.matchAll(/^import .* from '([^']+)';$/gm)].map((m) => m[1]), ['react', './safetySession']);
  });

  it('never across leaving the lab: the session lives in the lab screen’s own state, and START OVER resets it', () => {
    assert.match(SCREEN, /const \[session\] = useState\(\(\) => createSafetySession\(sessionCarryEpoch\)\);/);
    assert.match(SCREEN, /onStartOver=\{\(\) => \{\s*session\.reset\(\);\s*setRun\(\(n\) => n \+ 1\);/);
    assert.doesNotMatch(SCREEN.replace(/\/\*[\s\S]*?\*\//g, ''), /createLocalStore|AsyncStorage/);
  });

  it('the kept state writes in the same call that sets it, never from inside a state updater', () => {
    assert.match(HOOK, /const v = typeof next === 'function' \? \(next as \(prev: T\) => T\)\(latest\.current\) : next;\s*latest\.current = v;\s*if \(key\) session\?\.keep\(key, v\);\s*setValue\(v\);/);
    assert.match(HOOK, /const kept = key \? session\?\.kept<T>\(key\) : undefined;/);
  });

  it('Lesson 15 keeps its practice answers, the open card and site, the quick checks and the inspection in progress', () => {
    assert.match(PAGE15, /const \[answers, setAnswers\] = useKeptState<Record<string, string\[\]>>\(L15_KEPT\.answers, \{\}\);/);
    assert.match(PAGE15, /const \[openCard, setOpenCard\] = useKeptState<string \| undefined>\(L15_KEPT\.card, undefined\);/);
    assert.match(PAGE15, /const \[checksDone, setChecksDone\] = useKeptState<boolean>\(L15_KEPT\.checks, ctx\.isDone\);/);
    assert.match(PAGE15, /const \[envId, setEnvId\] = useKeptState<EnvironmentId \| undefined>\(L15_KEPT\.site, undefined\);/);
    assert.match(PAGE15, /const \[attempt, setAttempt\] = useKeptState<number>\(L15_KEPT\.attempt, 1\);/);
    assert.match(PAGE15, /keepKey=\{L15_KEPT\.inspection\}/);
    // the practice answers behave exactly like the shared useAnswers: a pick moves to the end of the tries
    assert.ok(PAGE15.includes('const pick = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));'));
    assert.ok(read('src/screens/lab/grounding/pages/DecisionCards.tsx').includes('const pick = (qid: string, cid: string) => setAnswers((a) => ({ ...a, [qid]: [...(a[qid] ?? []).filter((x) => x !== cid), cid] }));'));
  });

  it('Lesson 15: another site and START THIS SITE AGAIN still start a fresh inspection', () => {
    const choose = PAGE15.slice(PAGE15.indexOf('const choose = (id: EnvironmentId) => {'), PAGE15.indexOf('const walkState = '));
    // the site already open is left alone (its kept work too); only a different site drops the inspection
    assert.match(choose, /if \(id === envId\) return;\n\s*setEnvId\(id\);\n\s*setAttempt\(\(n\) => n \+ 1\);\n\s*\/\/[^\n]*\n\s*session\?\.drop\(L15_KEPT\.inspection\);/);
    assert.equal((choose.match(/session\?\.drop\(/g) ?? []).length, 1);
    const again = PAGE15.slice(PAGE15.indexOf('onStartAgain={() => {'), PAGE15.indexOf('startAgainLabel="START THIS SITE AGAIN"'));
    assert.match(again, /setAttempt\(\(n\) => n \+ 1\);/);
    assert.match(again, /session\?\.drop\(L15_KEPT\.inspection\);/);
    assert.match(PAGE15, /key=\{`\$\{env\.id\}-\$\{attempt\}`\}/);
  });

  it('the inspection in progress: records, what is recorded, the open object and a finished debrief', () => {
    assert.match(WORKBENCH, /const \[records, setRecords\] = useKeptState<Record<string, ObjectRecord>>\(keepKey && `\$\{keepKey\}\/records`, \{\}\);/);
    assert.match(WORKBENCH, /const \[recorded, setRecorded\] = useKeptState<Record<string, boolean>>\(keepKey && `\$\{keepKey\}\/recorded`, \{\}\);/);
    assert.match(WORKBENCH, /const \[openId, setOpenId\] = useKeptState<string \| undefined>\(keepKey && `\$\{keepKey\}\/open`, undefined\);/);
    assert.match(WORKBENCH, /const \[result, setResult\] = useKeptState<InspectionResult \| null>\(keepKey && `\$\{keepKey\}\/result`, null\);/);
    // a debrief that comes back is only shown again: the pass was banked when the inspection was finished
    assert.equal((WORKBENCH.match(/onResult\(r\);/g) ?? []).length, 1);
    const finish = WORKBENCH.slice(WORKBENCH.indexOf('const finish = (force: boolean) => {'), WORKBENCH.indexOf('const retryMissed = () => {'));
    assert.match(finish, /onResult\(r\);/);
  });

  it('the final test keeps Part 1 (answers and a result being read) and the final inspection in progress', () => {
    assert.match(PAGE18, /const \[answers, setAnswers\] = useKeptState<Record<string, string>>\(FINAL_KEPT\.answers, \{\}\);/);
    assert.match(PAGE18, /const \[result, setResult\] = useKeptState<DecisionsResult \| null>\(FINAL_KEPT\.result, null\);/);
    assert.match(PAGE18, /const \[attempt, setAttempt\] = useKeptState<number>\(FINAL_KEPT\.attempt, 1\);/);
    assert.match(PAGE18, /const \[fi, setFi\] = useKeptState<FinalInspection \| null>\(FINAL_KEPT\.site, null\);/);
    assert.match(PAGE18, /const \[fiAttempt, setFiAttempt\] = useKeptState<number>\(FINAL_KEPT\.siteAttempt, 0\);/);
    assert.match(PAGE18, /keepKey=\{FINAL_KEPT\.inspection\}/);
    // a new final inspection is a fresh version of a site
    assert.match(PAGE18, /const startFinal = \(\) => \{[\s\S]*?session\?\.drop\(FINAL_KEPT\.inspection\);\s*setFi\(\(prev\) => finalInspectionFor\(newSeed\(\), prev\?\.variant\.id\)\);/);
  });

  it('the names of the two pages never collide, and no name is a unit', () => {
    const names = (src: string, start: string) => [...src.slice(src.indexOf(start), src.indexOf('} as const;', src.indexOf(start))).matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const l15 = names(PAGE15, 'export const L15_KEPT = {');
    const fin = names(PAGE18, 'export const FINAL_KEPT = {');
    assert.equal(l15.length, 6);
    assert.equal(fin.length, 6);
    assert.equal(new Set([...l15, ...fin]).size, 12);
    assert.ok(l15.every((n) => n.startsWith('l15/')) && fin.every((n) => n.startsWith('final/')));
    for (const a of [...l15, ...fin]) for (const b of [...l15, ...fin]) if (a !== b) assert.ok(!b.startsWith(`${a}/`), `${a} would drop ${b}`);
  });
});
