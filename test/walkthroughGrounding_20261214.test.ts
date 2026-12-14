/**
 * Grounding & Electrical Fundamentals — THE GUIDES (owner 2026-12-14: "Write
 * the guides for each just like we have done for compression, gate").
 *
 *   1. every lesson has a finished guide, and its page shows that one;
 *   2. each guide passes the shared guide checks (test/support/guideChecks.ts:
 *      opening card, budgets, done lines, abbreviations, tap targets, kept
 *      settings, the words, the ending);
 *   3. the facts and wiring the 2026-12-14 audit corrected stay corrected;
 *   4. every setting a step keeps or needs is one its page reports.
 *
 * The guide WORDS are in data/lessonNN.ts (`tour`, `walkthrough`); the rest of
 * each guide is in pages/groundingGuides.ts.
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
const G = '../src/screens/lab/grounding/';
const { GROUNDING_WALKS, GROUNDING_BARE_WALKS, GROUNDING_GUIDE } = await import(`${G}pages/groundingGuides.ts`);
const { GROUNDING_LESSONS } = await import(`${G}data/index.ts`);
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');

type AnyRec = Record<string, any>;
const NUMS = Array.from({ length: 12 }, (_, i) => i + 1);
const END_NEXT = 'Next: the QUICK CHECKS have three questions on what you learned.';
const lesson = (n: number): AnyRec => GROUNDING_LESSONS.find((l: AnyRec) => l.num === n);
const labelsOf = (n: number): string[] => (lesson(n).interaction.kind === 'simulator' ? lesson(n).interaction.controls.map((c: AnyRec) => String(c.label)) : []);
const step = (n: number, id: string): AnyRec => GROUNDING_WALKS[n].steps.find((s: AnyRec) => s.id.endsWith(`.${id}`));
const nn = (n: number) => String(n).padStart(2, '0');

describe('1. every lesson has a finished guide, and its page shows it', () => {
  it('twelve guides, each from its lesson’s own tour and steps', () => {
    assert.deepEqual(Object.keys(GROUNDING_WALKS).map(Number), NUMS);
    for (const n of NUMS) {
      const w = GROUNDING_WALKS[n];
      assert.equal(w.id, `grounding.l${nn(n)}`);
      assert.deepEqual(w.steps.map((s: AnyRec) => s.id), lesson(n).walkthrough.map((s: AnyRec) => `ge.${nn(n)}.${s.id}`));
      assert.deepEqual(w.steps.map((s: AnyRec) => [s.do, s.notice, s.why]), lesson(n).walkthrough.map((s: AnyRec) => [s.do, s.notice, s.why]), `L${n}: the guide says the lesson's own words`);
      assert.deepEqual(w.tour.map((c: AnyRec) => c.line), lesson(n).tour.filter((t: AnyRec) => t.id !== 't_checks').map((t: AnyRec) => t.says));
    }
  });
  it('RATCHET: each page takes its guide from GROUNDING_WALKS (never a bare builder walk)', () => {
    for (const n of NUMS) {
      const src = read(`src/screens/lab/grounding/pages/Lesson${nn(n)}Page.tsx`);
      assert.match(src, new RegExp(`^const WALK = GROUNDING_WALKS\\[${n}\\];$`, 'm'), `Lesson${nn(n)}Page`);
      assert.doesNotMatch(src, /const WALK = (lesson\d\dWalk|cardLessonWalk)\(/);
    }
  });
  it('three QUICK CHECKS on every lesson, as the ending says', () => {
    for (const n of NUMS) assert.equal(lesson(n).checks.length, 3, `L${n}`);
  });
});

describe('2. the shared guide checks', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}: opening card, budgets, done lines, abbreviations, tap targets, words, ending`, () => {
      assert.deepEqual(guideProblems(GROUNDING_BARE_WALKS[n], GROUNDING_WALKS[n], GROUNDING_GUIDE[n], { labels: labelsOf(n), endNext: END_NEXT }), []);
    });
  }
  it('the opening cards, pinned', () => {
    assert.deepEqual(
      NUMS.map((n) => GROUNDING_WALKS[n].walkIntro.learn),
      [
        'How voltage, current and resistance work together in one simple loop.',
        'How to read a rating label and tell whether a power supply fits a device.',
        'How the loads on one circuit add up, and what sets the limit.',
        'Where current flows in normal use, and where it flows when something fails.',
        'How to inspect power equipment, and what each protection device watches for.',
        'How a balanced line keeps noise out of the sound.',
        'How a cable shield is connected, and how phantom power reaches a microphone.',
        'What a ground loop is, when it causes hum, and what fixes the hum.',
        'How the route of a cable decides how much hum and buzz it picks up.',
        'How to tell hum, buzz and other noises apart by their sound and their picture.',
        'How to find the cause of a noise one step at a time, with a hazard check first.',
        'How electrical habits fit into a whole job, from setting up to switching off.',
      ],
    );
  });
});

describe('3. what the 2026-12-14 audit corrected stays corrected', () => {
  it('Lesson 1: AC is 60 CYCLES a second (it reverses twice per cycle), never "reverses 60 times a second"', () => {
    assert.equal(step(1, 'view_ac_dc').why, 'AC goes through 60 full cycles every second on US power, and 50 in many other regions. It reverses direction twice in each cycle. DC keeps one direction.');
    assert.doesNotMatch(JSON.stringify(GROUNDING_WALKS[1]), /reverses direction (60|50) times/);
  });
  it('Lesson 1: the numbers the steps quote are Ohm’s law and the power law', () => {
    assert.equal(6 / 100, 0.06);
    assert.equal(Math.round(6 * 0.06 * 100) / 100, 0.36);
    assert.equal(12 / 100, 0.12);
    assert.equal(Math.round(12 * 0.12 * 100) / 100, 1.44);
    assert.match(step(1, 'set_6v').notice, /0\.06 A, which is 60 mA \(milliamperes\)\. P reads 0\.36 W/);
    assert.match(step(1, 'set_12v').notice, /I reads 0\.12 A, twice the 0\.06 A at VOLTS 6\.0 V\. P reads 1\.44 W, four times the 0\.36 W at VOLTS 6\.0 V/);
  });
  it('Lesson 1: the steps that read the loop keep the switch closed and RESISTANCE at 100 Ω; the READOUTS card lights only what is on screen', () => {
    assert.deepEqual(step(1, 'set_6v').keep.map((k: AnyRec) => k.rule), [{ param: 'switch', eq: 'closed' }, { param: 'resistance', eq: 100 }]);
    assert.deepEqual(step(1, 'set_12v').keep.map((k: AnyRec) => k.rule), [{ param: 'switch', eq: 'closed' }, { param: 'resistance', eq: 100 }]);
    assert.equal(GROUNDING_WALKS[1].tour.find((c: AnyRec) => c.id === 'ge.01.t_readouts').anchor, 'readouts');
  });
  it('Lesson 2: the first step is a real pick on the first card (it was read-only)', () => {
    assert.deepEqual(step(2, 'read_label').done, { param: 'l02_card_universal', eq: 'a_accept' });
  });
  it('Lesson 6: "the noise still cancels" is said only with MISMATCH back at 0 %', () => {
    const s = step(6, 'source_impedance_balanced');
    // (NOISE 100 % is the step's kept setting: it counts too, guideFinish withKeptRules.)
    assert.deepEqual(s.done, { all: [{ param: 'noise', eq: 100 }, { param: 'mismatch', eq: 0 }, { param: 'source', eq: 'impedance_balanced' }] });
    assert.match(s.do, /^Drag the MISMATCH slider back to 0 %\. Then tap SOURCE and pick IMPEDANCE-BALANCED\.$/);
    assert.deepEqual(s.tapTargets, ['lane:mismatch', 'key:source']);
  });
  it('Lesson 8: the second signal path RAISES the meter (it said the hum drops); arrows are promised only while SHOW PATHS is on', () => {
    assert.match(step(8, 'tap_second_path').notice, /the meter rises from NEGLIGIBLE to LOWER HUM, STILL THERE\.$/);
    assert.deepEqual(step(8, 'tap_healthy').requires.map((r: AnyRec) => r.rule), [{ param: 'paths', eq: 'on' }]);
  });
  it('Lesson 10: the A / B step is read on the spectrum (no sound needed) and counts only after A, then B', () => {
    const s = step(10, 'listen_b');
    assert.deepEqual(s.done, { all: [{ param: 'sound', eq: 'mains_hum' }, { param: 'region', eq: 50 }, { seq: [{ param: 'ab', eq: 'a' }, { param: 'ab', eq: 'b' }] }] });
    assert.equal(s.needsSound, undefined);
    assert.equal(step(10, 'compare_ripple').needsSound, undefined);
    assert.deepEqual(step(10, 'compare_ripple').tapTargets, ['key:sound']);
  });
});

describe('4. every setting a step keeps, needs or counts is one its page reports', () => {
  const REPORTED: Record<number, RegExp> = Object.fromEntries(NUMS.map((n) => [n, /useWalkState\(\{([^}]*)\}\)/]));
  for (const n of [1, 3, 4, 6, 7, 8, 10]) {
    it(`Lesson ${n}`, () => {
      const src = read(`src/screens/lab/grounding/pages/Lesson${nn(n)}Page.tsx`);
      const m = REPORTED[n].exec(src);
      assert.ok(m, 'the page reports its state with useWalkState({...})');
      const names = new Set(m![1].split(',').map((x) => x.split(':')[0].trim()).filter(Boolean));
      const w = GROUNDING_WALKS[n];
      const rules = [
        ...w.steps.flatMap((s: AnyRec) => [...(s.done ? [s.done] : []), ...(s.keep ?? []).map((k: AnyRec) => k.rule), ...(s.requires ?? []).map((r: AnyRec) => r.rule)]),
        ...w.tour.flatMap((c: AnyRec) => [...(c.requires ?? []), ...(c.nextRequires ?? [])].map((r: AnyRec) => r.rule)),
      ];
      for (const leaf of rules.flatMap((r: AnyRec) => ruleLeaves(r))) {
        const name = 'param' in leaf ? leaf.param : 'state' in leaf ? leaf.state : null;
        if (name) assert.ok(names.has(name), `L${n}: "${name}" is not reported by the page (${[...names].join(', ')})`);
      }
    });
  }
});

describe('5. every on-screen name a step tells the student to use is on the page', () => {
  // The page: the lesson's data WITHOUT its guide words (a name must be on the
  // screen, not only in the step that quotes it), plus the lab's own files.
  const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
  const filesIn = (dir: string): string[] =>
    readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
  const LAB = filesIn('src/screens/lab/grounding')
    .filter((f) => !/data\/lesson\d\d\.ts$/.test(f) && !/groundingGuides\.ts$/.test(f) && !/groundingScreenGuides/.test(f))
    .map(read)
    .join('\n');
  it('the check reads the page, not the guide’s own words', () => {
    const d = withoutGuide(read('src/screens/lab/grounding/data/lesson01.ts'));
    assert.doesNotMatch(d, /\n  tour: \[|\n  walkthrough: \[/);
    assert.match(d, /interaction:/);
  });
  for (const n of NUMS) {
    it(`Lesson ${n}`, () => {
      const src = `${withoutGuide(read(`src/screens/lab/grounding/data/lesson${nn(n)}.ts`))}\n${LAB}`;
      for (const q of quotedNames(GROUNDING_WALKS[n])) assert.ok(src.includes(q), `L${n}: “${q}” is not on the page`);
      for (const c of capsNames(GROUNDING_WALKS[n])) assert.ok(src.includes(c), `L${n}: ${c} is not on the page`);
    });
  }
});

describe('a kept setting counts (audit pass 2, G2-003)', () => {
  const flat = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flat) : [r]);
  it('every rule a step keeps is part of the rule that turns the step DONE', () => {
    let kept = 0;
    for (const w of Object.values(GROUNDING_WALKS) as AnyRec[]) {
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
    for (const w of Object.values(GROUNDING_WALKS) as AnyRec[]) {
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
