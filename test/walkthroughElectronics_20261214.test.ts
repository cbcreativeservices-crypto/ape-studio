/**
 * Electronics Workbench lab — THE GUIDES (Compression / Gate standard, as the
 * Grounding lab's test/walkthroughGrounding_20261214.test.ts).
 *
 *   1. every lesson with a built page has a finished guide, in the lesson's own words;
 *   2. each guide passes the shared guide checks (test/support/guideChecks.ts);
 *   3. every spot a guide points at exists on its page, and every dock spot is a real control;
 *   4. every setting a step counts, keeps or needs is one its page reports;
 *   5. every on-screen name a step tells the student to use is on the page;
 *   6. a kept setting counts.
 *
 * The guide WORDS are in data/lessonNN.ts (`tour`, `walkthrough`); the rest of
 * each guide is in pages/guides/guideNN.ts, assembled by pages/electronicsGuides.ts.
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
const E = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const { ELECTRONICS_WALKS, ELECTRONICS_BARE_WALKS, ELECTRONICS_GUIDE, ELECTRONICS_GUIDE_MAPS, ELECTRONICS_SCREEN_GUIDES, EW_END_NEXT } = await import(`${E}pages/electronicsGuides.ts`);
const { ELECTRONICS_LESSONS } = await import(`${E}data/index.ts`);
const { CASE_20 } = await import(`${E}data/case20.ts`);
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
/** Lesson 17 carries its symptom card in the bench values beside the controls (symptom, last, card); BenchLessonPage
 *  reports every bench value to the guide, so those are reported too (bug hunt 2, 2026-12-16). */
const { START_17 } = await import('../src/screens/lab/electronics/benches/lesson17Model.ts');

type AnyRec = Record<string, any>;
const nn = (n: number) => String(n).padStart(2, '0');
const lesson = (n: number): AnyRec => ELECTRONICS_LESSONS.find((l: AnyRec) => l.num === n);
const NUMS = Object.keys(ELECTRONICS_WALKS).map(Number).sort((a, b) => a - b);
/** A lesson's dock controls: its own, and on Lesson 20 (the case page) also JOB and LOG READING. */
const controlsOf = (n: number): AnyRec[] => {
  const L = lesson(n);
  if (L.interaction.kind !== 'simulator') return [];
  return n === 20 ? [{ id: 'job', label: 'JOB' }, ...CASE_20.controls, { id: 'log', label: 'LOG READING' }] : [...L.interaction.controls];
};
const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);
const anchorsOf = (w: AnyRec): string[] => [
  ...w.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
  ...w.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets)]),
  ...list(w.introduces),
];
const filesIn = (dir: string): string[] =>
  readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? filesIn(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));

describe('1. a finished guide for every built lesson, in the lesson’s own words', () => {
  it('RATCHET: every lesson whose bench, drawings or case bench is registered has a guide (and no guide without a page)', () => {
    const reg = read(`${DIR}/pages/registry.tsx`);
    const built = ELECTRONICS_LESSONS.map((l: AnyRec) => l.num).filter((n: number) => new RegExp(`^\\s*${n}: `, 'm').test(reg) || (n === 20 && /CASE_BENCH_20|BENCH_CASE_20/.test(reg)));
    assert.deepEqual(NUMS, built, 'guides (left) against built pages in pages/registry.tsx (right)');
  });
  for (const n of NUMS) {
    it(`Lesson ${n}`, () => {
      const w = ELECTRONICS_WALKS[n];
      const L = lesson(n);
      assert.equal(w.id, `electronics.l${nn(n)}`);
      assert.deepEqual(w.steps.map((s: AnyRec) => s.id), L.walkthrough.map((s: AnyRec) => `ew.${nn(n)}.${s.id}`));
      assert.deepEqual(w.steps.map((s: AnyRec) => [s.do, s.notice, s.why]), L.walkthrough.map((s: AnyRec) => [s.do, s.notice, s.why]), 'the guide says the lesson’s own words');
      assert.deepEqual(w.tour.map((c: AnyRec) => c.line), L.tour.map((t: AnyRec) => t.says));
      assert.equal(L.checks.length, 3, 'three QUICK CHECKS, as the ending says');
      for (const c of w.tour) assert.match(c.title, /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/, `${c.id}: a tour heading is an on-screen style name (${c.title})`);
    });
  }
});

describe('2. the shared guide checks', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}: opening card, budgets, done lines, abbreviations, tap targets, words, ending`, () => {
      const labels = controlsOf(n).map((c) => String(c.label));
      assert.deepEqual(guideProblems(ELECTRONICS_BARE_WALKS[n], ELECTRONICS_WALKS[n], ELECTRONICS_GUIDE[n], { labels, endNext: EW_END_NEXT }), []);
    });
  }
});

describe('3. every spot a guide points at is on its page', () => {
  const PAGES = ['BenchLessonPage.tsx', 'CardsLessonPage.tsx', 'CasePage.tsx', 'lessonParts.tsx'].map((f) => read(`${DIR}/pages/${f}`)).join('\n');
  for (const n of NUMS) {
    it(`Lesson ${n}`, () => {
      const L = lesson(n);
      const ids = new Set(controlsOf(n).map((c) => String(c.id)));
      const dock = ELECTRONICS_GUIDE_MAPS[n].dock as Record<string, string>;
      assert.deepEqual(Object.keys(dock).sort(), [...ids].sort(), 'the guide’s dock map lists exactly the page’s dock controls');
      const cards = L.interaction.kind === 'cards' ? L.interaction.cards.map((c: AnyRec) => String(c.id)) : n === 20 ? CASE_20.jobs.flatMap((j: AnyRec) => [j.hazard?.id, j.diagnosis?.id, j.action?.id].filter(Boolean)) : [];
      const benchSrc = [`${DIR}/benches/lesson${nn(n)}.tsx`, `${DIR}/benches/lesson${nn(n)}Model.ts`, `${DIR}/benches/case20.tsx`, `${DIR}/benches/case20Model.ts`].filter((f) => existsSync(join(ROOT, f))).map(read).join('\n');
      for (const a of new Set(anchorsOf(ELECTRONICS_WALKS[n]))) {
        if (a === 'readouts' || a === 'guideMe' || a === 'info') continue;
        const rack = /^(key|lane):(.+)$/.exec(a);
        if (rack) {
          assert.ok(ids.has(rack[2]), `${a}: no dock control "${rack[2]}"`);
          const lane = dock[rack[2]] === 'slider' || dock[rack[2]] === 'steps';
          assert.equal(rack[1], lane ? 'lane' : 'key', `${a}: a ${dock[rack[2]]} control is ${lane ? 'on the lane' : 'a key'}`);
          continue;
        }
        const m = new RegExp(`^ew\\.${nn(n)}\\.(.+)$`).exec(a);
        assert.ok(m, `${a}: not one of this lesson's names`);
        const local = m![1];
        assert.ok(!ids.has(local), `${a}: a dock control must be named key:${local} or lane:${local}`);
        // `<card id>_block`: a card with its own drawing, registered as one spot by CardsLessonPage (Lesson 18, WK5-18).
        const onPage = cards.includes(local) || (/_block$/.test(local) && cards.includes(local.replace(/_block$/, '')) && /`\$\{card\.id\}_block`/.test(PAGES)) || new RegExp(`['"\`]${local}['"\`]`).test(PAGES) || new RegExp(`['"\`.]${local}['"\`]`).test(benchSrc);
        assert.ok(onPage, `${a}: nothing on the page is named "${local}"`);
      }
    });
  }
});

describe('4. every setting a step counts, keeps or needs is one its page reports', () => {
  for (const n of NUMS) {
    it(`Lesson ${n}`, () => {
      const L = lesson(n);
      const names = new Set<string>(
        L.interaction.kind === 'cards'
          ? [...L.interaction.cards.map((c: AnyRec) => String(c.id)), 'picks']
          : [...controlsOf(n).map((c) => String(c.id)), 'state', 'picks', ...(n === 20 ? ['stage', 'track'] : ['refused']), ...(n === 17 ? Object.keys(START_17) : [])],
      );
      const w = ELECTRONICS_WALKS[n];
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
  const withoutGuide = (data: string) => data.replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
  const LAB = [...filesIn(DIR), 'src/screens/lab/kit/PagedLab.tsx', 'src/screens/lab/grounding/pages/lessonPartsA.tsx']
    .filter((f) => !/data\/lesson\d\d\.ts$/.test(f) && !/pages\/guides\//.test(f) && !/electronicsGuides\.ts$/.test(f) && !/electronics\/dev\//.test(f))
    .map(read)
    .join('\n');
  it('the check reads the page, not the guide’s own words', () => {
    const d = withoutGuide(read(`${DIR}/data/lesson02.ts`));
    assert.doesNotMatch(d, /\n  tour: \[|\n  walkthrough: \[/);
    assert.match(d, /interaction:/);
  });
  for (const n of NUMS) {
    it(`Lesson ${n}`, () => {
      const src = `${withoutGuide(read(`${DIR}/data/lesson${nn(n)}.ts`))}\n${LAB}`;
      for (const q of quotedNames(ELECTRONICS_WALKS[n])) assert.ok(src.includes(q), `L${n}: “${q}” is not on the page`);
      for (const c of capsNames(ELECTRONICS_WALKS[n])) assert.ok(src.includes(c), `L${n}: ${c} is not on the page`);
    });
  }
});

describe('6. a kept setting counts, and every guide has its "explain this screen" page', () => {
  const flat = (r: AnyRec): AnyRec[] => ('all' in r ? r.all.flatMap(flat) : [r]);
  it('every rule a step keeps is part of the rule that turns the step DONE', () => {
    for (const w of Object.values(ELECTRONICS_WALKS) as AnyRec[]) {
      for (const s of w.steps) {
        if (!s.keep?.length) continue;
        assert.ok(s.done, `${s.id}: a step that keeps a setting has a done rule`);
        const own = flat(s.done).map((r) => JSON.stringify(r));
        for (const k of s.keep) for (const r of flat(k.rule)) assert.ok(own.includes(JSON.stringify(r)), `${s.id}: ${JSON.stringify(r)} is kept but does not count`);
      }
    }
  });
  it('a screen guide for every guided lesson: intro within the word caps, five sections', () => {
    const words = (t: string) => t.trim().split(/\s+/).length;
    for (const n of NUMS) {
      const g = ELECTRONICS_SCREEN_GUIDES[n];
      assert.ok(g, `L${n}: no screen guide`);
      assert.ok(words(g.intro.learning) <= 30 && words(g.intro.start) <= 40, `L${n}: intro card too long`);
      for (const k of ['seeing', 'control', 'changes', 'teaches', 'tryThis']) assert.ok(g[k].length >= 2 && g[k].length <= 5, `L${n}: ${k} has ${g[k]?.length} lines`);
      const all = JSON.stringify(g);
      assert.doesNotMatch(all, /[→←↑↓▸►]/, `L${n}: an arrow in the screen guide`);
      assert.doesNotMatch(all, /\brecommend|--| - /i, `L${n}: "recommend" or a dash as punctuation`);
      assert.doesNotMatch(all, /\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i, `L${n}: "safe" as a verdict`);
    }
  });
});
