/**
 * Owner answers of 2026-12-15, fixer LF (follow-ups to fixers GC, SB and P6):
 *
 *   2  START OVER (PRACTICE) starts a new run of the Grounding lab: the
 *      capstone's answers kept for the visit are dropped (F3 + B6) and the
 *      page showing is drawn fresh.
 *   3  Safety Lesson 15: the three quick checks keep their marks for the visit
 *      (F3). CardLessonFrame takes the answers from the page when the page
 *      keeps them; every other user of the frame is unchanged.
 *   4  D1 + D5, "the interaction units are earned": a Grounding lesson with a
 *      simulator or an interactive drawing (1, 3, 4, 6, 7, 8, 10) counts only
 *      when its quick checks are right AND the page has once been in the state
 *      its guide asks for last. The card lessons and the capstone are unchanged.
 *
 * (1, the Safety C pin on the one quick-check card, is turned around in
 * test/screenGuide_safetyC_20261201.test.ts itself.)
 *
 * wording updated 2026-12-24, text audit
 *
 * Reads source as text, and loads the pure modules (the guides, the rule).
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier) && context.parentURL) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source without its comments (a rule quoted in a comment is not the code). */
const code = (p: string) => read(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

const G = 'src/screens/lab/grounding/';
const GP = `${G}pages/`;
const SP = 'src/screens/lab/safety/pages/';
const { GROUNDING_WALKS } = await import(`../${GP}groundingGuides.ts`);
const { GOAL_LEFT, HANDS_ON_LESSONS, goalHolds, goalLine, goalStep } = await import(`../${GP}handsOnGoal.ts`);
const { forgetCapstoneWork, keepCapstoneWork, keptCapstoneWork, NO_ROUTE_VISIT } = await import(`../${GP}capstoneVisit.ts`);
const { createSafetySession } = await import('../src/screens/lab/safety/engine/sessionUnits.ts');

const page = (n: number) => `${GP}Lesson${String(n).padStart(2, '0')}Page.tsx`;
const CARD_LESSONS = [2, 5, 9, 11, 12] as const;

/**
 * THE TABLE: lesson → the state that counts (the done rule of the guide's last
 * step that has one), the page's walk state at its start, that state reached,
 * and the one line the student reads while it is still to do (at the start).
 */
const TABLE: Readonly<Record<number, { step: string; start: Record<string, string | number>; goal: Record<string, string | number>; line: string }>> = {
  1: { step: 'ge.01.view_ac_dc', start: { view: 'circuit', switch: 'open', volts: 9, resistance: 220 }, goal: { view: 'ac_dc' }, line: 'Tap VIEW and pick AC / DC.' },
  3: { step: 'ge.03.set_upstream_unknown', start: { upstream: 'verified', circuit: 'A', strip_b: 20 }, goal: { upstream: 'unknown' }, line: 'Tap UPSTREAM and pick UNKNOWN.' },
  4: { step: 'ge.04.case_class2', start: { case: 'fault_pe' }, goal: { case: 'class2' }, line: 'Tap CASE and pick CLASS II.' },
  6: {
    step: 'ge.06.pick_guitar_cable',
    start: { noise: 40, mismatch: 0, source: 'differential' },
    goal: { job: 'job_guitar' },
    line: 'Tap CABLE PICKER, pick JOB 2, the passive guitar, and pick its cable.',
  },
  7: { step: 'ge.07.tap_phantom_pin1_open', start: { config: 'p_normal' }, goal: { config: 'p_open_pin1' }, line: 'Tap PHANTOM and pick “Phantom · Pin 1 open”.' },
  8: { step: 'ge.08.tap_radio', start: { scenario: 's2_susceptible', paths: 'on' }, goal: { scenario: 's5_rf' }, line: 'Tap SCENARIO and pick “Radio interference”.' },
  10: {
    step: 'ge.10.pick_room_hum',
    start: { sound: 'clean', region: 60, ab: 'b', listen: 'off' },
    goal: { sound: 'transformer_acoustic', ab: 'b' },
    line: 'Tap SOUND and pick “Transformer hum in the room”.',
  },
};

describe('2. START OVER (PRACTICE) starts a new run of the Grounding lab', () => {
  const S = code(`${G}GroundingElectricalLabScreen.tsx`);
  it('the lab screen hands the shell onStartOver: the capstone’s kept answers go, and the run number goes up', () => {
    assert.match(S, /import \{ forgetCapstoneWork \} from '\.\/pages\/capstoneVisit';/);
    assert.match(S, /const \[run, setRun\] = useState\(0\);/);
    assert.match(S, /const onStartOver = useCallback\(\(\) => \{\s*forgetCapstoneWork\(\);\s*setRun\(\(n\) => n \+ 1\);\s*\}, \[\]\);/);
    assert.match(S, /onStartOver=\{onStartOver\}/);
  });
  it('a new run is a new lab: the shell is keyed by the run, so the page showing is drawn fresh (the Safety lab’s pattern)', () => {
    assert.match(S, /<PagedLab\s+key=\{run\}\s+labId=\{GROUNDING_LAB_ID\}/);
    assert.match(code('src/screens/lab/safety/SafetyLabScreen.tsx'), /<PagedLab\s+key=\{run\}/);
  });
  it('the shell calls onStartOver once its page marks are cleared', () => {
    const shell = code('src/screens/lab/kit/PagedLab.tsx');
    assert.match(shell, /const doReset = \(\) => \{[\s\S]*?setPage\(0\);[\s\S]*?onStartOver\?\.\(\);/);
  });
  it('forgetCapstoneWork drops the kept answers whatever the page marks say (no page done, or credited pages that keep their mark)', () => {
    const work = { answers: { d1: 'a' }, result: null, missing: [], attempt: 1 };
    forgetCapstoneWork();
    keepCapstoneWork(NO_ROUTE_VISIT, work, []);
    assert.deepEqual(keptCapstoneWork(NO_ROUTE_VISIT, () => false)?.answers, { d1: 'a' });
    forgetCapstoneWork();
    assert.equal(keptCapstoneWork(NO_ROUTE_VISIT, () => false), null);
    keepCapstoneWork(NO_ROUTE_VISIT, work, [0, 3]);
    forgetCapstoneWork();
    assert.equal(keptCapstoneWork(NO_ROUTE_VISIT, () => true), null);
  });
});

describe('3. Safety Lesson 15: the three quick checks keep their marks for the visit', () => {
  const D = code(`${GP}DecisionCards.tsx`);
  const P15 = code(`${SP}SafetyInspectorPage.tsx`);
  const frame = D.slice(D.indexOf('export function CardLessonFrame('), D.indexOf('export function QuickChecks('));

  it('CardLessonFrame takes the answers from the page when the page keeps them, and keeps its own otherwise', () => {
    assert.match(frame, /checkAnswers\?: readonly \[Answers, \(qid: string, cid: string\) => void\];/);
    assert.match(frame, /const own = useAnswers\(\);\s*const \[answers, pick\] = checkAnswers \?\? own;/);
    // the frame still marks the page from the checks alone, and still draws the one QUICK CHECKS
    assert.match(frame, /if \(allRight && !ctx\.isDone\) ctx\.markDone\(\);/);
    assert.match(frame, /<QuickChecks checks=\{L\.checks\} anchor=\{checksAnchor\} answers=\{answers\} allRight=\{allRight\} onPick=\{pick\} \/>/);
  });

  it('only Safety Lesson 15 hands answers in: every other card lesson of the three labs is unchanged', () => {
    const users: string[] = [];
    const walk = (dir: string) => {
      for (const e of readdirSync(join(ROOT, dir), { withFileTypes: true })) {
        const p = `${dir}/${e.name}`;
        if (e.isDirectory()) walk(p);
        else if (e.name.endsWith('.tsx') && read(p).includes('<CardLessonFrame')) users.push(p);
      }
    };
    walk('src/screens/lab');
    assert.deepEqual(users.sort(), [
      ...CARD_LESSONS.map((n) => page(n)),
      `${SP}BLessonPage.tsx`,
      `${SP}SafetyCardLessonPage.tsx`,
      `${SP}SafetyInspectorPage.tsx`,
    ].sort());
    for (const u of users) {
      const hands = /checkAnswers=/.test(code(u));
      assert.equal(hands, u === `${SP}SafetyInspectorPage.tsx`, u);
    }
  });

  it('Lesson 15 keeps the answers under a name of its own, with the same pick as its practice cards', () => {
    assert.match(P15, /export const L15_CHECK_ANSWERS = 'l15\/checkAnswers';/);
    assert.match(P15, /const \[checkAnswers, setCheckAnswers\] = useKeptState<Record<string, string\[\]>>\(L15_CHECK_ANSWERS, \{\}\);/);
    assert.match(P15, /const pickCheck = \(qid: string, cid: string\) => setCheckAnswers\(\(a\) => \(\{ \.\.\.a, \[qid\]: \[\.\.\.\(a\[qid\] \?\? \[\]\)\.filter\(\(x\) => x !== cid\), cid\] \}\)\);/);
    assert.match(P15, /const pick = \(qid: string, cid: string\) => setAnswers\(\(a\) => \(\{ \.\.\.a, \[qid\]: \[\.\.\.\(a\[qid\] \?\? \[\]\)\.filter\(\(x\) => x !== cid\), cid\] \}\)\);/);
    assert.match(P15, /<CardLessonFrame\s+lesson=\{FRAME_LESSON\}\s+ctx=\{frameCtx\}\s+checksAnchor="sa\.15\.checks"\s+checkAnswers=\{\[checkAnswers, pickCheck\]\}/);
    // "every check right" is still kept apart, so the lesson's own done rule is untouched
    assert.match(P15, /const \[checksDone, setChecksDone\] = useKeptState<boolean>\(L15_KEPT\.checks, ctx\.isDone\);/);
    assert.match(P15, /if \(cardsRight && checksDone && inspectionsDone && !ctx\.isDone\) ctx\.markDone\(\);/);
  });

  it('the name collides with no other kept name, and dropping another name never drops it', () => {
    const names = (src: string, start: string) => [...src.slice(src.indexOf(start), src.indexOf('} as const;', src.indexOf(start))).matchAll(/'([^']+)'/g)].map((m) => m[1]);
    const others = [...names(P15, 'export const L15_KEPT = {'), ...names(code(`${SP}SafetyAssessmentPage.tsx`), 'export const FINAL_KEPT = {')];
    assert.equal(others.length, 12);
    const mine = 'l15/checkAnswers';
    for (const o of others) {
      assert.notEqual(o, mine);
      assert.ok(!mine.startsWith(`${o}/`), `dropping ${o} would drop ${mine}`);
      assert.ok(!o.startsWith(`${mine}/`), `dropping ${mine} would drop ${o}`);
    }
  });

  it('in the session: kept through a page change, untouched by another name’s drop, gone on START OVER', () => {
    const s = createSafetySession();
    const marks = { c1: ['a_wrong', 'a_right'], c2: ['b_right'] };
    s.keep('l15/checkAnswers', marks);
    assert.deepEqual(s.kept('l15/checkAnswers'), marks);
    s.drop('l15/checks');
    s.drop('l15/inspection');
    assert.deepEqual(s.kept('l15/checkAnswers'), marks);
    s.reset();
    assert.equal(s.kept('l15/checkAnswers'), undefined);
  });
});

describe('4. D1 + D5: a simulator lesson counts once its quick checks are right AND its hands-on step is done once', () => {
  it('the lessons: every Rack Unit page of the lab, and only those (1, 3, 4, 6, 7, 8, 10)', () => {
    assert.deepEqual([...HANDS_ON_LESSONS], [1, 3, 4, 6, 7, 8, 10]);
    assert.deepEqual(Object.keys(TABLE).map(Number), [...HANDS_ON_LESSONS]);
    const racks = (f: string) => [...code(`${GP}${f}`).matchAll(/num: (\d+),\s*page: \{[^}]*?manualDone: true, rack: true/g)].map((m) => Number(m[1]));
    assert.deepEqual(racks('groupA.ts'), [3, 4, 6]);
    assert.deepEqual(racks('groupB.ts'), [7, 8, 10]);
    assert.doesNotMatch(code(`${GP}groupC.ts`), /rack: true/);
    assert.match(code(`${G}GroundingElectricalLabScreen.tsx`), /const LESSON_01_PAGE: GroupPage = \{\s*num: 1,[\s\S]*?manualDone: true,\s*rack: true,/);
  });

  for (const n of [1, 3, 4, 6, 7, 8, 10] as const) {
    const row = TABLE[n];
    it(`Lesson ${n}: the state that counts is the guide’s last step with a rule (${row.step})`, () => {
      const walk = GROUNDING_WALKS[n];
      const step = goalStep(walk);
      assert.equal(step?.id, row.step);
      assert.ok(step?.done, 'the step has a done rule');
      // every step after it only reads (no rule): nothing later asks for a state
      const at = walk.steps.findIndex((s: { id?: string }) => s.id === row.step);
      for (const later of walk.steps.slice(at + 1)) assert.equal(later.done, undefined, later.id);
      // not reached at the page's start; reached in the goal state; a different value takes it away again
      assert.equal(goalHolds(walk, row.start), false, 'the start state does not count');
      assert.equal(goalHolds(walk, { ...row.start, ...row.goal }), true, 'the goal state counts');
      assert.equal(goalHolds(walk, {}), false, 'an empty state does not count');
      // the line: one fixed sentence, then the guide's own DO for that step
      assert.equal(step?.do, row.line);
      assert.equal(goalLine(walk, row.start), `${GOAL_LEFT} ${row.line}`);
    });
  }

  it('Lesson 7’s guide ends on a reading step, which asks for no state: the step before it counts', () => {
    const steps = GROUNDING_WALKS[7].steps;
    assert.equal(steps[steps.length - 1].id, 'ge.07.read_key');
    assert.equal(steps[steps.length - 1].done, undefined);
    assert.equal(goalStep(GROUNDING_WALKS[7])?.id, 'ge.07.tap_phantom_pin1_open');
  });

  it('Lesson 6: JOB 2 picked is not enough, its cable has to be right (the page reports the job only once solved)', () => {
    assert.match(code(page(6)), /useWalkState\(\{ noise, mismatch, source, job: jobDone\(job\) \? job : undefined, picks \}\)/);
    assert.equal(goalHolds(GROUNDING_WALKS[6], { noise: 40, mismatch: 0, source: 'differential', job: undefined }), false);
    assert.equal(goalHolds(GROUNDING_WALKS[6], { job: 'job_mic' }), false);
  });

  it('Lesson 10: the state needs A / B on “B · noisy” too, and the line asks for it first while it is on A', () => {
    const walk = GROUNDING_WALKS[10];
    assert.equal(goalHolds(walk, { sound: 'transformer_acoustic', ab: 'a' }), false);
    assert.equal(goalHolds(walk, { sound: 'transformer_acoustic', ab: 'b' }), true);
    assert.equal(
      goalLine(walk, { sound: 'clean', region: 60, ab: 'a', listen: 'off' }),
      `${GOAL_LEFT} First, tap A / B and pick “B · noisy”. Tap SOUND and pick “Transformer hum in the room”.`,
    );
    // SOUND already right, only A / B off: the line asks for A / B alone, never for the sound again
    assert.equal(
      goalLine(walk, { sound: 'transformer_acoustic', region: 60, ab: 'a', listen: 'off' }),
      `${GOAL_LEFT} Tap A / B and pick “B · noisy”.`,
    );
    // read on the picture: LISTEN (the sound) is no part of it
    assert.equal(goalHolds(walk, { sound: 'transformer_acoustic', ab: 'b', listen: 'off' }), true);
  });

  it('the page starts are the ones the table assumes (a start that already counted would make the rule empty)', () => {
    assert.match(read(`${G}art/circuit/model.ts`), /export const START = \{ volts: 9, ohms: 220, switchPos: 'open' as SwitchPos, view: 'circuit' as ViewId, short: false \} as const;/);
    assert.match(read(`${G}art/distribution/model.ts`), /export const START = \{[^\n]*upstream: 'verified' as Upstream \} as const;/);
    assert.match(read(`${G}art/faultPaths/model.ts`), /export const START_CASE: FaultCase = 'fault_pe';/);
    assert.match(read(`${G}art/shields/model.ts`), /export const START_VIEW: ViewId = 'p_normal';/);
    assert.match(read(`${G}art/groundLoop/model.ts`), /export const START = \{ scenario: 's2_susceptible' as L08ScenarioId, paths: true \} as const;/);
    assert.match(read(`${G}art/humScope/model.ts`), /export const START = \{ sound: 'clean' as SoundId, region: 60 as Region, ab: 'b' as AB \} as const;/);
    assert.match(code(page(6)), /const \[tries, setTries\] = useState<Partial<Record<JobId, CableId\[\]>>>\(\{\}\);/);
  });

  it('the one fixed sentence is the Safety lab’s, word for word, in plain words', () => {
    assert.equal(GOAL_LEFT, 'The quick checks are done. One step is left to finish the lesson.');
    assert.match(read(`${SP}simGoal.ts`), /export const SIM_GOAL_LEFT = 'The quick checks are done\. One step is left to finish the lesson\.';/);
    assert.doesNotMatch(GOAL_LEFT, /[—–]|recommend/);
  });

  it('“reached once” latches in the page, is never stored, and never takes a mark away', () => {
    const hook = code(`${GP}useGoalReached.ts`);
    assert.match(hook, /const holds = goalHolds\(walk, state\);\s*const \[reached, setReached\] = useState\(false\);\s*useEffect\(\(\) => \{\s*if \(holds\) setReached\(true\);\s*\}, \[holds\]\);\s*return reached \|\| holds;/);
    assert.doesNotMatch(hook, /setReached\(false\)|createLocalStore|AsyncStorage|localStorage|markDone|isDone/);
    // the rule itself is pure: the node test above loaded it
    assert.doesNotMatch(code(`${GP}handsOnGoal.ts`), /from 'react|react-native/);
  });

  it('Lesson 1 marks itself done only with both, and says what is left in the guide’s words', () => {
    const s = code(page(1));
    assert.match(s, /const goalReached = useGoalReached\(WALK, walkState\);/);
    assert.match(s, /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\);[\s\S]*?\}, \[allRight, goalReached\]\);/);
    assert.equal((s.match(/markDone\(/g) ?? []).length, 1);
    assert.match(s, /goalLeft=\{goalReached \|\| ctx\.isDone \? null : goalLine\(WALK, walkState\)\}/);
  });

  it('Lessons 3, 4, 6 (group A): the shared hook marks done only with both; each page hands in its own state', () => {
    const parts = code(`${GP}lessonPartsA.tsx`);
    assert.match(parts, /export function useLessonChecks\(L: LessonDef, ctx: PageCtx, goalReached: boolean\) \{/);
    assert.match(parts, /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\);[\s\S]*?\}, \[allRight, goalReached\]\);/);
    assert.equal((parts.match(/markDone\(/g) ?? []).length, 1);
    assert.match(parts, /goalLeft: string \| null;/);
    for (const n of [3, 4, 6] as const) {
      const s = code(page(n));
      assert.match(s, /const goalReached = useGoalReached\(WALK, walkState\);\s*const \{ answers, allRight, pick \} = useLessonChecks\(L, ctx, goalReached\);/, `Lesson ${n}`);
      assert.match(s, /goalLeft=\{goalReached \|\| ctx\.isDone \? null : goalLine\(WALK, walkState\)\}/, `Lesson ${n}`);
      assert.doesNotMatch(s, /markDone\(/, `Lesson ${n}`);
    }
  });

  it('Lessons 7, 8, 10 (group B): the shared end marks done only with both; each page hands in its own state', () => {
    const parts = code(`${GP}groupBParts.tsx`);
    assert.match(parts, /goalReached: boolean;\s*goalLeft: string \| null;/);
    assert.match(parts, /if \(allRight && goalReached && !ctx\.isDone\) ctx\.markDone\(\);[\s\S]*?\}, \[allRight, goalReached\]\);/);
    assert.equal((parts.match(/markDone\(/g) ?? []).length, 1);
    for (const n of [7, 8, 10] as const) {
      const s = code(page(n));
      assert.match(s, /const goalReached = useGoalReached\(WALK, walkState\);/, `Lesson ${n}`);
      assert.match(s, /goalReached=\{goalReached\} goalLeft=\{goalReached \|\| ctx\.isDone \? null : goalLine\(WALK, walkState\)\}/, `Lesson ${n}`);
      assert.doesNotMatch(s, /markDone\(/, `Lesson ${n}`);
    }
  });

  it('every one of the seven pages reads the state from its own guide (GROUNDING_WALKS[n]) and its own walk state', () => {
    for (const n of HANDS_ON_LESSONS) {
      const s = code(page(n));
      assert.match(s, new RegExp(`const WALK = GROUNDING_WALKS\\[${n}\\];`), `Lesson ${n}`);
      assert.match(s, /const walk: WalkBinding = \{ walk: WALK, state: walkState, setters: walkSetters \};/, `Lesson ${n}`);
      assert.match(s, /import \{ goalLine \} from '\.\/handsOnGoal';\nimport \{ useGoalReached \} from '\.\/useGoalReached';/, `Lesson ${n}`);
    }
  });

  it('a lesson already counted keeps its mark and its credit: no page takes a mark back (a START OVER practice run clears the local mark, so the line shows again there; credit stays)', () => {
    // `goalReached || ctx.isDone ? null : …` on all seven (pinned above); and nothing in the pages un-marks
    for (const f of readdirSync(join(ROOT, GP)).filter((x) => /\.tsx?$/.test(x))) {
      assert.doesNotMatch(code(`${GP}${f}`), /unmark|markUndone|resetPagedProgress|removeLabUnit/i, f);
    }
  });

  it('the line is drawn by the one QUICK CHECKS, under the all-right line, only once every check is right; ≥ 9 pt', () => {
    const D = code(`${GP}DecisionCards.tsx`);
    const quick = D.slice(D.indexOf('export function QuickChecks('), D.indexOf('export function CheckCard('));
    assert.match(quick, /goalLeft\?: string \| null;/);
    assert.match(
      quick,
      /\{allRight \? <Text style=\{styles\.allRight\}>✓ Every quick check is answered correctly\.<\/Text> : null\}\s*\{allRight && goalLeft \? <Text style=\{styles\.goalLeft\}>\{goalLeft\}<\/Text> : null\}/,
    );
    const size = Number(/goalLeft: \{[^}]*fontSize: ([\d.]+)/.exec(D)?.[1]);
    assert.ok(size >= 9, `goalLeft is ${size} pt`);
    assert.doesNotMatch(quick, /markDone|isDone|useState|useEffect/);
  });

  it('the card lessons and the capstone are unchanged: quick checks alone (the capstone: a pass)', () => {
    for (const n of CARD_LESSONS) {
      const s = code(page(n));
      assert.doesNotMatch(s, /useGoalReached|goalLine|goalLeft|goalReached/, `Lesson ${n}`);
      assert.match(s, /<CardLessonFrame\b/, `Lesson ${n}`);
    }
    const cap = code(`${GP}CapstonePage.tsx`);
    assert.doesNotMatch(cap, /useGoalReached|goalLine|goalLeft|goalReached/);
    assert.match(cap, /if \(rec\.added && !ctx\.isDone\) ctx\.markDone\(\);/);
    assert.match(code(`${GP}DecisionCards.tsx`), /export function CardLessonFrame\([\s\S]*?if \(allRight && !ctx\.isDone\) ctx\.markDone\(\);/);
  });

  it('credit (Phase 6) is banked only from the page’s own mark: no lesson page banks a unit itself', () => {
    for (const f of readdirSync(join(ROOT, GP)).filter((x) => /\.tsx?$/.test(x))) assert.doesNotMatch(code(`${GP}${f}`), /markLabUnit|labCompletion/, f);
    const S = code(`${G}GroundingElectricalLabScreen.tsx`);
    assert.match(S, /const onPageDone = useCallback\(\(index: number\) => \{\s*markLabUnit\(GROUNDING_LAB_KEY, `p\$\{index \+ 1\}`\);\s*\}, \[\]\);/);
    // the shell calls onPageDone from markDone, for a page newly marked
    assert.match(code('src/screens/lab/kit/PagedLab.tsx'), /if \(fresh && page < pages\.length\) onPageDone\?\.\(page\);/);
  });

  it('the what’s-left screen says the rule once, truthfully for both kinds of lesson', () => {
    const S = read(`${G}GroundingElectricalLabScreen.tsx`);
    const line = /const HANDS_ON = '([^']*)';/.exec(S)?.[1];
    assert.equal(
      line,
      'A lesson counts once every one of its quick checks is answered correctly. A lesson with controls in the dock also needs one hands-on step; that lesson names the step under its quick checks. The capstone counts once you pass it. NEXT moves on without counting the page.',
    );
    assert.doesNotMatch(String(line), /[—–]|recommend/);
    assert.match(S, /handsOnDetail=\{HANDS_ON\}/);
  });
});
