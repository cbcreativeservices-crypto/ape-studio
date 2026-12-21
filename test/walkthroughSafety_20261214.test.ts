/**
 * Professional Audio Safety — THE GUIDES (owner 2026-12-14: "Write the guides
 * for each just like we have done for compression, gate").
 *
 *   1. every lesson has a finished guide, and its page shows that one;
 *   2. each guide passes the shared guide checks (test/support/guideChecks.ts:
 *      opening card, budgets, done lines, abbreviations, tap targets, kept
 *      settings, the words, the ending);
 *   3. the numbers and wiring the 2026-12-14 audit set stay as set;
 *   4. every setting a step keeps or counts is one its page reports;
 *   5. every on-screen name a step tells the student to use is on the page.
 *
 * The guide WORDS are in data/lessonNN.ts (`tour`, `walkthrough`); the rest of
 * each guide is in pages/safetyGuides.ts.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
const SA = '../src/screens/lab/safety/';
const SRC = 'src/screens/lab/safety/';
const { SAFETY_WALKS, SAFETY_BARE_WALKS, SAFETY_GUIDE } = await import(`${SA}pages/safetyGuides.ts`);
const { SAFETY_LESSONS } = await import(`${SA}data/index.ts`);
const { allowedHours, dailyDose, fmtPct, fmtTime, lesson02StateId } = await import(`${SA}engine/exposure.ts`);
const { L07, lesson07StateId, RESPONSES, SCENES, CONDITION_LABEL } = await import(`${SA}engine/stability.ts`);
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');

type AnyRec = Record<string, any>;
const NUMS = Array.from({ length: 15 }, (_, i) => i + 1);
const SIMS = [2, 7];
const STACK = [1, 3, 4, 5, 6, 8];
const PICK = [9, 10, 11, 12, 13, 14];
const lesson = (n: number): AnyRec => SAFETY_LESSONS.find((l: AnyRec) => l.num === n);
const labelsOf = (n: number): string[] => (lesson(n).interaction.kind === 'simulator' ? lesson(n).interaction.controls.map((c: AnyRec) => String(c.label)) : []);
const step = (n: number, id: string): AnyRec => SAFETY_WALKS[n].steps.find((s: AnyRec) => s.id.endsWith(`.${id}`));
const tour = (n: number, id: string): AnyRec => SAFETY_WALKS[n].tour.find((t: AnyRec) => t.id.endsWith(`.${id}`) || t.id === id);
const nn = (n: number) => String(n).padStart(2, '0');
const COUNT: Record<number, string> = { 3: 'three', 4: 'four' };
const endOf = (n: number): string =>
  n === 15
    ? 'Next: answer the practice cards and the QUICK CHECKS, then pass the two required inspections: Recording Studio, and Touring Load-In and Load-Out.'
    : SIMS.includes(n)
      ? `Next: the QUICK CHECKS have ${COUNT[lesson(n).checks.length]} questions on what you learned.`
      : `Next: answer every card, then the QUICK CHECKS: ${COUNT[lesson(n).checks.length]} questions on what you learned.`;

describe('1. every lesson has a finished guide, and its page shows it', () => {
  it('fifteen guides, each from its lesson’s own tour and steps', () => {
    assert.deepEqual(Object.keys(SAFETY_WALKS).map(Number), NUMS);
    for (const n of NUMS) {
      const w = SAFETY_WALKS[n];
      assert.equal(w.id, `safety.l${nn(n)}`);
      assert.deepEqual(w.steps.map((s: AnyRec) => s.id), lesson(n).walkthrough.map((s: AnyRec) => `sa.${nn(n)}.${s.id}`));
      assert.deepEqual(w.steps.map((s: AnyRec) => [s.do, s.notice, s.why]), lesson(n).walkthrough.map((s: AnyRec) => [s.do, s.notice, s.why]), `L${n}: the guide says the lesson's own words`);
      assert.deepEqual(w.tour.map((c: AnyRec) => c.line), lesson(n).tour.filter((t: AnyRec) => t.id !== 't_checks').map((t: AnyRec) => t.says));
    }
  });
  it('RATCHET: each page takes its guide from SAFETY_WALKS (never a bare builder walk)', () => {
    const cards = read(`${SRC}pages/SafetyCardLessonPage.tsx`);
    for (const n of STACK) assert.match(cards, new RegExp(`^const WALK_0${n} = SAFETY_WALKS\\[${n}\\];$`, 'm'), `Lesson ${n}`);
    assert.doesNotMatch(cards, /= safetyCardWalk\(/);
    assert.match(read(`${SRC}pages/BLessonPage.tsx`), /^  const WALK = SAFETY_WALKS\[L\.num\];$/m);
    assert.doesNotMatch(read(`${SRC}pages/BLessonPage.tsx`), /= bLessonWalk\(/);
    for (const n of SIMS) {
      const src = read(`${SRC}pages/SafetyLesson${nn(n)}Page.tsx`);
      assert.match(src, new RegExp(`^const WALK = SAFETY_WALKS\\[${n}\\];$`, 'm'), `Lesson ${n}`);
      assert.doesNotMatch(src, /const WALK = lesson\d\dWalk\(/);
    }
    assert.match(read(`${SRC}pages/SafetyInspectorPage.tsx`), /^export const INSPECTOR_WALK = SAFETY_WALKS\[15\];$/m);
  });
  it('the ending names the true number of QUICK CHECKS, and the cards where the lesson counts them', () => {
    for (const n of NUMS) {
      assert.ok(COUNT[lesson(n).checks.length], `L${n}: ${lesson(n).checks.length} checks`);
      assert.equal(SAFETY_WALKS[n].endNext, endOf(n), `L${n}`);
    }
    // "answer every card" is true: these pages show their ✓ line only when every card is right.
    assert.match(read(`${SRC}pages/SafetyCardLessonPage.tsx`), /cards\.every\(\(c\) => isRight\(answers, c\.id, c\.correctId\)\)/);
  });
});

describe('2. the shared guide checks', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}: opening card, budgets, done lines, abbreviations, tap targets, words, ending`, () => {
      assert.deepEqual(guideProblems(SAFETY_BARE_WALKS[n], SAFETY_WALKS[n], SAFETY_GUIDE[n], { labels: labelsOf(n), endNext: endOf(n), recommendedIsATerm: n === 2 }), []);
    });
  }
  it('the opening cards, pinned', () => {
    assert.deepEqual(
      NUMS.map((n) => SAFETY_WALKS[n].walkIntro.learn),
      [
        'How to respond to a hazard: seven steps that every lesson in this lab uses.',
        'How loud sound adds up over a workday, and why a little more level costs a lot of time.',
        'How to protect the people who listen: performers on monitors, and the audience.',
        'When protective equipment helps, and why other controls come before it.',
        'How to plan a lift or a move before anyone picks anything up.',
        'How to keep exits, aisles and step-free routes clear for every person.',
        'Why objects tip over, and why a real stand or stack needs more than a simple model.',
        'How people, vehicles and heavy cases share a loading dock without meeting.',
        'When work at height can go ahead, and when it must stop.',
        'How to respond to electrical and fire hazards around audio equipment.',
        'How posture, reach and tiredness lead to injury over a long working day.',
        'How weather changes an outdoor show, and who decides when work stops.',
        'How to speak up about a hazard clearly, and stay respectful.',
        'What to find before work starts, and what to do first in an emergency.',
        'How a full safety inspection runs, from the first look to the debrief.',
      ],
    );
  });
  it('no card repeats the old filler lines', () => {
    const all = JSON.stringify(SAFETY_WALKS);
    assert.doesNotMatch(all, /This card is marked as a safety decision/);
    assert.doesNotMatch(all, /explained, not just marked/);
    assert.doesNotMatch(all, /life-safety system|static stability/);
  });
});

describe('3. the numbers and wiring the 2026-12-14 audit set', () => {
  const seg = (dBA: number, hours: number, measured = true) => ({ label: 'x', dBA, hours, measured });
  const total = (segs: AnyRec[]) => {
    const r = dailyDose(segs);
    assert.ok(r.ok);
    return r;
  };
  it('Lesson 2: every percentage and time a NOTICE quotes is the engine’s own', () => {
    assert.equal(fmtPct(total([seg(85, 8)]).totalPct), '100%');
    assert.match(step(2, 'set_85_8h').notice, /^TOTAL reads 100%: 85 dBA for 8 hours/);
    assert.equal(fmtPct(total([seg(88, 2)]).totalPct), '50%');
    assert.equal(fmtTime(allowedHours(88)), '4 h');
    assert.equal(fmtTime(allowedHours(85)), '8 h');
    assert.match(step(2, 'raise_to_88').notice, /^TOTAL reads 50%, and ALLOWED reads 4 h/);
    const day = total([seg(85, 2), seg(91, 1), seg(97, 0.25)]);
    assert.deepEqual(day.segments.map((s: AnyRec) => fmtPct(s.pct)), ['25%', '50%', '50%']);
    assert.equal(fmtPct(day.totalPct), '125%');
    assert.match(step(2, 'build_example_day').notice, /The three shares are 25%, 50% and 50%, and TOTAL reads 125%\.$/);
    assert.equal(fmtPct(total([seg(85, 2), seg(91, 1), seg(94, 0.25)]).totalPct), '100%');
    assert.equal(fmtPct(total([seg(85, 2), seg(91, 1), seg(91, 0.25)]).totalPct), '87.5%');
    assert.equal(step(2, 'reduce_last').notice, 'With SHOW PEAK at 94 dBA, TOTAL read 100%. With SHOW PEAK at 91 dBA, TOTAL reads 87.5%.');
  });
  it('Lesson 2: the states the steps count are the planner’s own', () => {
    assert.equal(lesson02StateId([seg(85, 8)]), 'ref_85_8h');
    assert.equal(lesson02StateId([seg(88, 2)]), 'seg_88_2h');
    assert.equal(lesson02StateId([seg(85, 2), seg(91, 1), seg(97, 0.25)]), 'example_day');
    assert.equal(lesson02StateId([seg(85, 2), seg(91, 1), seg(94, 0.25)]), 'example_reduced');
    assert.equal(lesson02StateId([seg(85, 2), seg(91, 1), seg(91, 0.25)]), 'example_lower');
    // A quiet break changes no total: it is below the model's range.
    const withBreak = total([seg(85, 2), seg(91, 1), seg(70, 0.5), seg(91, 0.25)]);
    assert.equal(fmtPct(withBreak.totalPct), '87.5%');
    assert.match(step(2, 'add_break').notice, /TOTAL does not change/);
  });
  it('Lesson 2: SHOW PEAK goes to 94 dBA and then 91 dBA; the last step counts on LOAD-IN only', () => {
    assert.deepEqual(step(2, 'reduce_last').done, { all: [{ param: 'segments', eq: 3 }, { param: 'selected', eq: 'SHOW PEAK' }, { seq: [{ state: 'state', eq: 'example_reduced' }, { state: 'state', eq: 'example_lower' }] }] });
    assert.deepEqual(step(2, 'reduce_last').keep.map((k: AnyRec) => k.rule), [{ param: 'segments', eq: 3 }, { param: 'selected', eq: 'SHOW PEAK' }]);
    assert.deepEqual(step(2, 'mark_unmeasured').done, { all: [{ param: 'selected', eq: 'LOAD-IN' }, { param: 'measured', eq: 'unmeasured' }] });
    // After QUIET BREAK the break is the selected segment and MEASURED is locked on it,
    // so the last step selects a segment first (audit S-C-005).
    assert.match(step(2, 'mark_unmeasured').do, /^Tap SEGMENTS and select LOAD-IN\. Then tap MEASURED and pick UNMEASURED\.$/);
    assert.deepEqual(step(2, 'mark_unmeasured').tapTargets, ['key:segments', 'key:measured']);
  });
  it('Lesson 2: the first step starts from one LOAD-IN segment at 85 dBA, whatever the day held', () => {
    assert.deepEqual(step(2, 'set_85_8h').keep.map((k: AnyRec) => k.rule), [{ all: [{ param: 'segments', eq: 1 }, { param: 'level', eq: 85 }] }]);
    const model = read(`${SRC}art/c_exposure/model.ts`);
    assert.match(model, /\{ id: 'load_in', kind: 'work', label: 'LOAD-IN', short: 'LOAD-IN', dBA: 85, hours: 2 \}/);
    assert.match(read(`${SRC}pages/SafetyLesson02Page.tsx`), /<LabChip label="REMOVE ALL"/);
  });
  it('Lesson 7: the three offsets are the lesson’s own, read with the base at 0.4 m, the side view and no condition', () => {
    assert.deepEqual([L07.b, L07.inside, L07.threshold, L07.outside], [0.4, 0.1, 0.4, 0.5]);
    for (const [id, x] of [['set_inside', 0.1], ['set_threshold', 0.4], ['set_outside', 0.5]] as const) {
      const s = step(7, id);
      assert.match(s.do, new RegExp(`${String(x).replace('.', '\\.')} m\\.$`), id);
      assert.deepEqual(s.keep.map((k: AnyRec) => k.rule), [{ param: 'scene', eq: 'model' }, { param: 'condition', eq: 'none' }, { param: 'half_width', eq: 0.4 }], id);
      assert.equal(lesson07StateId({ b: 0.4, x, condition: 'none', scene: null, response: null }), id.replace('set_', ''));
    }
  });
  it('Lesson 7: "inside the base again" is said only with OFFSET x back at 0.1 m; the last step is the PUBLIC NEARBY scene', () => {
    assert.deepEqual(step(7, 'add_unknown_rating').done, { all: [{ param: 'scene', eq: 'model' }, { param: 'half_width', eq: 0.4 }, { param: 'offset', eq: 0.1 }, { state: 'state', eq: 'cond_unknown_rating' }] });
    assert.equal(lesson07StateId({ b: 0.4, x: 0.1, condition: 'unknown_rating', scene: null, response: null }), 'cond_unknown_rating');
    assert.equal(CONDITION_LABEL.unknown_rating, 'UNKNOWN RATING');
    assert.deepEqual(step(7, 'respond_public').done, { all: [{ param: 'scene', eq: 'public' }, { param: 'response', eq: 'restrict' }] });
    assert.equal(SCENES.find((s: AnyRec) => s.id === 'public').label, 'PUBLIC NEARBY');
    assert.equal(RESPONSES.find((r: AnyRec) => r.id === 'restrict').label, 'RESTRICT AREA AND GET CORRECTION');
    assert.match(read(`${SRC}art/c_stability/scene.tsx`), /HOLD · PENDING QUALIFIED CORRECTION/);
    // The full words are on the plate in the drawing (the STATUS readout says only HOLD), so the step lights the plate (S2-020).
    assert.equal(step(7, 'respond_public').notice, 'The plate on the drawing reads HOLD · PENDING QUALIFIED CORRECTION, and RESPONSE reads RESTRICTED.');
    assert.ok([step(7, 'respond_public').anchor].flat().includes('sa.07.hold'));
    assert.match(read(`${SRC}art/c_stability/scene.tsx`), /<WalkAnchor id="sa\.07\.hold"/);
  });
  it('Lesson 6: the last step lights the BEFORE / AFTER switch it tells the student to tap', () => {
    assert.deepEqual(step(6, 'compare_views').tapTargets, ['sa.06.before_after']);
    assert.match(read(`${SRC}art/venuePlan/scene.tsx`), /<WalkAnchor id="sa\.06\.before_after"/);
    assert.match(read(`${SRC}art/venuePlan/geometry.ts`), /before: 'BEFORE', after: 'AFTER'/);
  });
  it('Lesson 15: each "open" step lights its own line in the PRACTICE CARDS list', () => {
    assert.deepEqual(step(15, 'open_inspected').tapTargets, ['sa.15.card_inspected.entry']);
    assert.deepEqual(step(15, 'open_pending').tapTargets, ['sa.15.card_pending.entry']);
    assert.deepEqual(step(15, 'choose_site').tapTargets, ['sa.15.sites']);
    const page = read(`${SRC}pages/SafetyInspectorPage.tsx`);
    assert.match(page, /<WalkAnchor id="sa\.15\.cards"/);
    assert.match(page, /<WalkAnchor key=\{c\.id\} id=\{practiceEntryAnchor\(c\.id\)\}>/);
    assert.match(page, /PRACTICE CARDS · OPEN ONE/);
    assert.match(page, /CHOOSE A SITE/);
    assert.match(read(`${SRC}pages/InspectorWalk.ts`), /`sa\.15\.\$\{cardId\.replace\(\/\^s15_\/, ''\)\}\.entry`/);
  });
  it('a step that answers a card counts only the card’s right answer', () => {
    for (const n of STACK) {
      const cards: AnyRec[] = lesson(n).interaction.cards;
      for (const s of SAFETY_WALKS[n].steps) {
        if (!s.done || 'seq' in s.done) continue; // Lesson 6's last step counts the BEFORE / AFTER view, not a card
        // Every rule a step counts (its own card, and a card it keeps answered) is a card's right answer.
        for (const r of 'all' in s.done ? s.done.all : [s.done]) {
          const card = cards.find((c) => c.id === r.param);
          assert.ok(card, `${s.id}: ${JSON.stringify(r)}`);
          assert.equal(r.eq, card.correctId, s.id);
        }
        assert.ok(s.tapTargets?.length, `${s.id}: the choices are lit`);
      }
    }
  });
  it('a step that opens a card names a card of its lesson', () => {
    for (const n of [...PICK, 15]) {
      const ids: string[] = lesson(n).interaction.cards.map((c: AnyRec) => c.id);
      for (const s of SAFETY_WALKS[n].steps) {
        const leaf = s.done && 'state' in s.done ? s.done : null;
        if (leaf) assert.ok(ids.includes(leaf.eq), `${s.id}: ${leaf.eq}`);
      }
    }
  });
});

describe('4. every setting a step keeps or counts is one its page reports', () => {
  const reported = (file: string): Set<string> => {
    const src = read(file).replace(/^\s*\/\/.*$/gm, '');
    const m = /useWalkState\(\{([^}]*)\}\)/.exec(src);
    assert.ok(m, `${file} reports its state with useWalkState({...})`);
    return new Set(m![1].split(',').map((x) => x.split(':')[0].trim()).filter(Boolean));
  };
  const leavesOf = (n: number): AnyRec[] =>
    SAFETY_WALKS[n].steps
      .flatMap((s: AnyRec) => [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule), ...(s.requires ?? []).map((r: AnyRec) => r.rule)])
      .flatMap((r: AnyRec) => ruleLeaves(r));
  for (const [n, file] of [[2, 'SafetyLesson02Page.tsx'], [7, 'SafetyLesson07Page.tsx'], [15, 'SafetyInspectorPage.tsx']] as const) {
    it(`Lesson ${n}`, () => {
      const names = reported(`${SRC}pages/${file}`);
      for (const leaf of leavesOf(n)) {
        const name = 'param' in leaf ? leaf.param : 'state' in leaf ? leaf.state : null;
        if (name) assert.ok(names.has(name), `L${n}: "${name}" is not reported by the page (${[...names].join(', ')})`);
      }
    });
  }
  it('Lesson 7 reports "model" while no scene is open, so the guide can ask for the side view', () => {
    assert.match(read(`${SRC}pages/SafetyLesson07Page.tsx`), /scene: s\.scene \?\? 'model',/);
  });
});

describe('5. every on-screen name a step tells the student to use is on the page', () => {
  // The page: the lesson's data WITHOUT its guide words (a name must be on the
  // screen, not only in the step that quotes it), plus the files that draw it.
  const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
  const sourcesOf = (n: number): string =>
    [
      withoutGuide(read(`${SRC}data/lesson${nn(n)}.ts`)),
      ...[
        ...(n === 2 ? [`${SRC}pages/SafetyLesson02Page.tsx`, `${SRC}art/c_exposure/model.ts`] : []),
        ...(n === 7 ? [`${SRC}pages/SafetyLesson07Page.tsx`, `${SRC}engine/stability.ts`] : []),
        ...(n === 6 ? [`${SRC}art/venuePlan/geometry.ts`] : []),
        ...(n === 15 ? [`${SRC}pages/SafetyInspectorPage.tsx`] : []),
      ].map(read),
    ].join('\n');
  it('the check reads the page, not the guide’s own words', () => {
    const d = withoutGuide(read(`${SRC}data/lesson02.ts`));
    assert.doesNotMatch(d, /\n  tour: \[|\n  walkthrough: \[/);
    assert.doesNotMatch(d, /Tap SEGMENTS and select LOAD-IN/);
    assert.match(d, /interaction:/);
  });
  for (const n of NUMS) {
    it(`Lesson ${n}`, () => {
      const src = sourcesOf(n);
      for (const q of quotedNames(SAFETY_WALKS[n])) assert.ok(src.includes(q) || src.includes(q.replace(/‘/g, '“').replace(/’(?=$)/, '”')), `L${n}: “${q}” is not on the page`);
      for (const c of capsNames(SAFETY_WALKS[n])) assert.ok(src.includes(c), `L${n}: ${c} is not on the page`);
    });
  }
  it('a step that answers or opens a card names it by its own title', () => {
    for (const n of [...STACK, ...PICK, 15]) {
      const titles: string[] = lesson(n).interaction.cards.map((c: AnyRec) => c.title);
      // A Lesson 13 title holds a quoted request (Manager: “Just move that console yourself”). A step that names it
      // prints the request in single marks inside the double ones, so a title is matched in that form too.
      const named = titles.flatMap((t) => [t, t.replace(/“/g, '‘').replace(/”/g, '’')]);
      for (const s of SAFETY_WALKS[n].steps) for (const q of quotedNames({ ...SAFETY_WALKS[n], steps: [{ ...s, doneLine: '' }] })) assert.ok(named.includes(q), `${s.id}: “${q}” is not a card title`);
    }
  });
});

describe('6. audit pass 2 (2026-12-14): what the second read found', () => {
  const page = (f: string) => read(`${SRC}pages/${f}`);
  const seg = (dBA: number, hours: number, measured = true) => ({ label: 'x', dBA, hours, measured });
  const total = (segs: AnyRec[]) => {
    const r = dailyDose(segs);
    assert.ok(r.ok);
    return r;
  };
  it('S2-001 / S2-002 / S2-013: every pick, open and site tap is a change the guide sees', () => {
    // The guide checks a step only after the page reports a change (evaluate.ts): a card answered or opened
    // before its step reported none when it was tapped again, and the step could not finish.
    // (B8 / A5, 2026-12-15: the same pick also notes the card answered last and a card answered right once)
    assert.match(page('SafetyCardLessonPage.tsx'), /const pick = \(q: string, c: string\) => \{\s*pickAnswer\(q, c\);\s*setPicks\(\(n\) => n \+ 1\);/);
    assert.match(page('SafetyCardLessonPage.tsx'), /cardWalkValue\(c, answers\[c\.id\]\)\]\)\), picks, \.\.\.reported \}\)/);
    assert.match(page('BLessonPage.tsx'), /const onOpen = \(id: string\) => \{\s*setOpenId\(id\);\s*setOpens\(\(n\) => n \+ 1\);\s*\};/);
    assert.equal(page('BLessonPage.tsx').split('setOpenId').length - 1, 2, 'declared once, called once: every open goes through onOpen');
    const insp = page('SafetyInspectorPage.tsx');
    assert.match(insp, /setTaps\(\(n\) => n \+ 1\);\s*\/\/ The site already open stays as it is[^\n]*\n\s*if \(id === envId\) return;/, 'counted BEFORE the early return for the open site');
    assert.match(insp, /setOpenCard\(c\.id\);\s*setTaps\(\(n\) => n \+ 1\);/);
  });
  it('S2-001 / S2-002: the same on the Grounding card pages', () => {
    const g = (n: string) => read(`src/screens/lab/grounding/pages/Lesson${n}Page.tsx`);
    for (const n of ['02', '05']) assert.match(g(n), /cardWalkValue\(c, answers\[c\.id\]\)\]\)\), picks \}\)/, n);
    for (const n of ['09', '11', '12']) assert.match(g(n), /useWalkState\(\{ card: openId, opens \}\)/, n);
    for (const n of ['11', '12']) assert.match(g(n), /onOpen=\{onOpen\}/, n);
    assert.equal(g('09').split('setOpens((n) => n + 1);').length - 1, 2, 'Lesson 9 opens from the plan and from the list');
  });
  it('S2-003 / S2-004 / S2-015: Lesson 3’s NOTICE lines say what the drawing shows after the right answer', () => {
    const G = read(`${SRC}art/monitorPath/geometry.ts`);
    // owner answer B8 (2026-12-15): each tag follows its own card (r.start, r.verify, r.test), not a stage count
    assert.match(G, /path: !r\.start \? \{ text: 'UNMUTED', ok: false \} : listening \? \{ text: 'UNMUTED', ok: true \} : \{ text: 'MUTED', ok: true \}/);
    assert.match(G, /listener: !r\.start \? \{ text: 'WEARING', ok: false \} : r\.verify && r\.test \? \{ text: 'WEARING', ok: true \} : \{ text: 'NOT WEARING', ok: true \}/);
    assert.match(G, /meterWord: !r\.start \? 'HIGH' : listening \? 'MID' : 'LOW'/);
    assert.match(G, /routing: tag\(r\.verify, 'VERIFIED', 'UNVERIFIED'\)/);
    assert.equal(step(3, 'set_start').notice, 'The PATH tag now reads MUTED and the LISTENER tag reads NOT WEARING, and the relative meter reads LOW. The ROUTING tag still reads UNVERIFIED.');
    assert.match(step(3, 'verify_signal').notice, /^The ROUTING tag now reads VERIFIED\./);
    // The NOTICE reads the LISTENER tag, which needs “Starting condition” right, so step 2 asks for card 1 first.
    assert.deepEqual(step(3, 'verify_signal').keep, [{ rule: { param: 's03_card_start', eq: 'a_mute_down' }, hint: 'First, answer the card “Starting condition”.' }]);
    // Owner answer A5 (2026-12-15): the FEEDBACK FAULT lamp is drawn LIT, steady, on the spike card only (it
    // was unlit in every state). The NOTICE still speaks of the card, in the past tense.
    assert.match(read(`${SRC}art/monitorPath/scene.tsx`), /The FEEDBACK FAULT marker is\n \* drawn LIT, steady, while the spike card is the card in hand/);
    assert.match(read(`${SRC}art/monitorPath/scene.tsx`), /<LampLens b=\{FAULT\} color=\{SA_INK\.stop\} on=\{faultLit\} \/>/);
    assert.match(step(3, 'handle_spike').notice, /^On this card, the FEEDBACK FAULT marker lit\. The right response mutes the path before anything else\.$/);
    assert.doesNotMatch(step(3, 'handle_spike').notice, /marker is lit/);
    assert.match(read(`${SRC}data/lesson03.ts`), /'Path MUTED \/ UNMUTED tag'/);
    for (const t of ['PATH', 'LISTENER', 'ROUTING', 'TEST', 'LIMITER', 'PERFORMER']) assert.ok(tour(3, 't_status').line.includes(t), t);
  });
  it('S2-005 / S2-010 / S2-021: Lesson 2 builds the example day from any state, and its first step needs no repair', () => {
    assert.equal(step(2, 'build_example_day').do, 'Tap SEGMENTS and tap REMOVE ALL. Then add LOAD-IN, SOUNDCHECK and SHOW PEAK.');
    assert.equal(step(2, 'build_example_day').keep, undefined);
    assert.deepEqual(step(2, 'build_example_day').tapTargets, ['key:segments']);
    // REMOVE ALL, then the three presets, is the example day: 25% + 50% + 50%.
    const day = total([seg(85, 2), seg(91, 1), seg(97, 0.25)]);
    assert.equal(fmtPct(day.totalPct), '125%');
    const M = read(`${SRC}art/c_exposure/model.ts`);
    for (const [label, dBA, hours] of [['LOAD-IN', 85, 2], ['SOUNDCHECK', 91, 1], ['SHOW PEAK', 97, 0.25]] as const) {
      assert.match(M, new RegExp(`label: '${label}'[^}]*dBA: ${dBA}, hours: ${String(hours).replace('.', '\\.')} \\}`), label);
    }
    assert.doesNotMatch(page('groupCWalk.ts'), /t_options: \['sa\.02\.distance'/, 'a card that asks for no tap pulses no key');
    assert.equal(step(2, 'set_85_8h').do, 'Drag the DURATION slider to 8 h.');
    assert.equal(step(7, 'set_inside').do, 'Drag the OFFSET x slider to 0.1 m.');
  });
  it('S2-009: the sliders the guides ask for are bound by name', () => {
    assert.match(read('src/screens/lab/rack/RackUnit.tsx'), /faders\.find\(\(x\) => x\.anchor === name\)/, 'the rack binds a requested slider by `anchor`');
    for (const [f, ids] of [['SafetyLesson02Page.tsx', ['level', 'duration']], ['SafetyLesson07Page.tsx', ['half_width', 'offset']]] as const) {
      for (const id of ids) assert.match(page(f), new RegExp(`id: '${id}',\\s*label: [^\\n]*\\n(\\s*//[^\\n]*\\n)*\\s*anchor: '${id}',`), `${f}: ${id}`);
    }
    for (const [f, ids] of [['Lesson01Page.tsx', ['volts', 'resistance']], ['Lesson06Page.tsx', ['noise', 'mismatch']]] as const) {
      for (const id of ids) assert.match(read(`src/screens/lab/grounding/pages/${f}`), new RegExp(`anchor: '${id}',`), `${f}: ${id}`);
    }
    assert.match(page('SafetyLesson02Page.tsx'), /initialParam="duration"/);
    assert.match(page('SafetyLesson07Page.tsx'), /initialParam="offset"/);
  });
  it('S2-006 / S2-007: Lesson 6 says what the ROUTE CHECK box really does, and ends on the view its NOTICE describes', () => {
    const G = read(`${SRC}art/venuePlan/geometry.ts`);
    assert.match(G, /text: 'Reroute through the exit door: BLOCKS EXIT', blocked: true/);
    assert.match(G, /text: 'Exit path: CLEAR', blocked: false/);
    assert.match(step(6, 'reject_exit_route').notice, /^In BEFORE, the route check reads “Reroute through the exit door: BLOCKS EXIT”/);
    assert.doesNotMatch(tour(6, 't_conflicts').line, /After each fix/);
    assert.match(step(6, 'compare_views').do, /then tap AFTER again\.$/);
    assert.match(step(6, 'compare_views').notice, /^In AFTER/);
    assert.match(read(`${SRC}art/venuePlan/scene.tsx`), /useState<View>\('before'\)/);
  });
  it('S2-008 / S2-022: Lesson 12’s thunder clock adds up', () => {
    // Thunder at 3:40 and still at 3:50; 20 minutes later (4:10) it thunders again; 35 minutes after that is 4:45.
    const G = read(`${SRC}art/b_festival/geometry.ts`);
    assert.match(G, /case 's12_card_rain_power':\n(\s*\/\/[^\n]*\n)*\s*return \{ windOver: true, clock: '0 MIN', minutes: 0 \};/);
    const D = read(`${SRC}data/lesson12.ts`);
    assert.match(D, /title: '3:50 p\.m\. Rain near the power distribution'[\s\S]{0,400}'Thunder is still rumbling\.'/);
    // Pass 2 again, S2-C-001: the drawing's clock reads 20 MIN at this card until it is answered correctly; the card says the same in the present tense.
    assert.match(D, /'Everyone is sheltered\. It has been twenty minutes since the last thunder\.'/);
    assert.match(step(12, 'open_clearing').notice, /^35 minutes have passed since the last thunder,/);
  });
  it('S2-011 / S2-025: a quiet break adds no dose and lowers none; the alert names the recommended daily dose', () => {
    const texts = [read(`${SRC}data/lesson02.ts`), read(`${SRC}data/assessment.ts`)].join('\n');
    assert.doesNotMatch(texts, /lowers? future exposure|lower what comes next|protects hearing from what comes next/i);
    // (The takeaway that says "exposure budget" is a specification sentence: an owner question, left as it is.)
    assert.match(read(`${SRC}data/lesson02.ts`), /alert: 'Recommended daily dose exceeded \(125%\)\. Fifteen minutes at 97 dBA used half of the recommended daily dose\.'/);
    assert.equal(step(2, 'add_break').why, 'Time in the quiet adds nothing to the dose. It never undoes exposure already taken.');
  });
  it('S2-012 / S2-016 / S2-019 / S2-023 / S2-024: small truths', () => {
    assert.match(SAFETY_WALKS[8].walkIntro.next, /from the stage door to the truck\.$/);
    assert.match(read(`${SRC}data/lesson08.ts`), /from the stage door to the truck/);
    const insp = page('SafetyInspectorPage.tsx');
    assert.match(insp, /passed guided inspections of the Recording Studio/);
    assert.match(SAFETY_WALKS[15].endNext, /pass the two required inspections: Recording Studio, and Touring Load-In and Load-Out\.$/);
    assert.match(step(7, 'set_outside').notice, /a dashed outline shows how the object would tip/);
    assert.match(tour(1, 't_cards').line, /^Each card is one decision about a hazard in the room\./);
    // An "Open …" step's NOTICE describes the situation; it never gives the right reply away before the student chooses.
    for (const id of ['open_console', 'open_loop']) assert.doesNotMatch(step(13, id).notice, /right reply|strongest reply/i, id);
  });
  it('G2-001 on the two slider lessons: picking the option that is already selected is a change the guide sees', () => {
    for (const f of ['SafetyLesson02Page.tsx', 'SafetyLesson07Page.tsx']) {
      const P = page(f);
      assert.match(P, /const picked = \(\) => setPicks\(\(n\) => n \+ 1\);/, f);
      assert.match(P, /\n    picks,\n  \}\);/, `${f}: reported to the guide`);
      // Every tap key's option list counts the pick before it sets anything.
      const selects = P.match(/onSelect: \(id\) => [^\n]*/g) ?? [];
      assert.ok(selects.length >= 2, f);
      for (const s of selects) assert.equal(s, 'onSelect: (id) => {', `${f}: ${s}`);
      assert.equal((P.match(/onSelect: \(id\) => \{\n\s*picked\(\);/g) ?? []).length, selects.length, f);
    }
    assert.match(page('SafetyLesson02Page.tsx'), /onPress=\{\(\) => \{ picked\(\); setPlan\(\(p\) => select\(p, s\.id\)\); \}\}/, 'selecting a segment that is already selected counts too');
  });
  it('Lesson 7 (phone walk): a step whose NOTICE reads the drawing lights the drawing first, so the card keeps off it', () => {
    // Seen at 375 x 812: the card sat on the model while its NOTICE said "a dashed outline shows how the object would tip".
    for (const id of ['set_inside', 'set_threshold', 'set_outside', 'add_unknown_rating']) {
      assert.equal([step(7, id).anchor].flat()[0], 'sa.07.model', id);
    }
  });
  it('S2-014: START OVER is a new lab, so page 1 shows nothing answered', () => {
    const scr = read(`${SRC}SafetyLabScreen.tsx`);
    assert.match(scr, /<PagedLab\s+key=\{run\}/);
    assert.match(scr, /session\.reset\(\);\s*setRun\(\(n\) => n \+ 1\);/);
  });
});

describe('a kept setting counts (audit pass 2, G2-003)', () => {
  const flat = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flat) : [r]);
  it('every rule a step keeps is part of the rule that turns the step DONE', () => {
    let kept = 0;
    for (const w of Object.values(SAFETY_WALKS) as AnyRec[]) {
      for (const s of w.steps) {
        if (!s.keep?.length) continue;
        assert.ok(s.done, `${s.id}: a step that keeps a setting has a done rule`);
        const own = flat(s.done).map((r) => JSON.stringify(r));
        for (const k of s.keep) for (const r of flat(k.rule)) {
          kept += 1;
          assert.ok(own.includes(JSON.stringify(r)), `${s.id}: ${JSON.stringify(r)} is kept but does not count`);
        }
      }
    }
    assert.ok(kept > 0);
  });
  it('the finish adds each kept rule once, in front of the step’s own rule', () => {
    const src = readFileSync(join(ROOT, 'src/screens/lab/kit/guideFinish.ts'), 'utf8').replace(/\r\n/g, '\n');
    assert.match(src, /const steps = walk\.steps\.map\(\(s\) => withKeptRules\(\{ \.\.\.s, \.\.\.strip\(f\.steps\?\.\[localId\(s\.id\)\] \?\? \{\}\) \}\)\);/);
    assert.match(src, /return kept\.length \? \{ \.\.\.s, done: \{ all: \[\.\.\.kept, \.\.\.own\] \} \} : s;/);
  });
});

// ─────────────────────────────────────────────── a pick step says what it waits for (phone walk, 2026-12-14)
describe('a step that waits for ONE answer on a card says so', () => {
  // Walked at 375 x 812: “pick an answer”, a wrong pick, and the guide card stayed as it was with no word on
  // why. The step waits for the answer that fits, so its DO says that.
  const flat = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flat) : [r]);
  it('every step whose rule names one choice of a decision card never ends its DO with a bare “pick an answer.”', () => {
    let seen = 0;
    let fits = 0;
    for (const w of Object.values(SAFETY_WALKS) as AnyRec[]) {
      for (const s of w.steps) {
        if (!s.done || !flat(s.done).some((r) => typeof r.param === 'string' && /_(card|match)_/.test(r.param) && typeof r.eq === 'string' && /^[a-d]_/.test(r.eq))) continue;
        seen += 1;
        assert.doesNotMatch(s.do, /pick an? (answer|response|plan|route|verdict|protection)\.$/, `${s.id}: ${s.do}`);
        if (/that fits\.$/.test(s.do)) fits += 1;
      }
    }
    assert.ok(seen >= 7 && fits >= 7, `pick steps seen: ${seen}, saying “that fits”: ${fits}`);
  });
});
