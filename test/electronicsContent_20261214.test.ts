/**
 * Electronics Workbench Lab — content validation (Phase 1, 2026-12-14; every
 * default PAUSED for the owner's review [MD:D89]). Pins the lesson standard
 * (test/support/electronicsLessonChecks.ts: ids, units, three quick checks,
 * the MODEL line, cards, dock controls, the guide's anchors and budgets, the
 * task, the house wording rules), the 20 lessons in their five sections, the
 * 43 completion units, and the four case benches (three fixed jobs each,
 * evidence before diagnosis, the stop-work jobs).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ELECTRONICS_LESSONS, ELECTRONICS_CASES, ELECTRONICS_FINAL_CASES, CASE_20 } from '../src/screens/lab/electronics/data/index.ts';
import { ELECTRONICS_LESSON_UNITS, ELECTRONICS_UNITS, CASE_UNITS, ELECTRONICS_LAB_KEY } from '../src/screens/lab/electronics/units.ts';
import { SECTION_TITLES } from '../src/screens/lab/electronics/labTypes.ts';
import { lessonProblems, caseProblems } from './support/electronicsLessonChecks.ts';

const SECTION_OF: Readonly<Record<number, string>> = Object.fromEntries(
  [[1, 4, 'A'], [5, 7, 'B'], [8, 12, 'C'], [13, 17, 'D'], [18, 20, 'E']].flatMap(([a, b, s]) =>
    Array.from({ length: (b as number) - (a as number) + 1 }, (_, i) => [(a as number) + i, s]),
  ),
);

describe('Electronics Workbench: the 20 lessons', () => {
  it('are all there, in order, each in its section', () => {
    assert.equal(ELECTRONICS_LESSONS.length, 20);
    ELECTRONICS_LESSONS.forEach((l, i) => {
      assert.equal(l.num, i + 1, `${l.id}: num`);
      assert.equal(l.section, SECTION_OF[l.num], `${l.id}: section`);
      assert.ok(SECTION_TITLES[l.section], `${l.id}: section title`);
    });
    assert.deepEqual(ELECTRONICS_LESSONS.map((l) => l.id), Object.keys(ELECTRONICS_LESSON_UNITS));
  });

  for (const l of ELECTRONICS_LESSONS) {
    it(`Lesson ${l.num} (${l.id}) meets the lesson standard`, () => {
      assert.deepEqual(lessonProblems(l), []);
    });
  }

  /** Lesson numbers with a bench registered: a line `NN: BENCH_NN` in pages/registry.tsx. */
  const REGISTERED = new Set(
    [...readFileSync(join(process.cwd(), 'src/screens/lab/electronics/pages/registry.tsx'), 'utf8').replace(/\r\n/g, '\n').matchAll(/^\s*(\d+): BENCH_\d\d\b/gm)].map((m) => Number(m[1])),
  );
  it('only Lessons 1 and 18 are card lessons; every other lesson is a bench with a task (Lesson 20: its three jobs)', () => {
    for (const l of ELECTRONICS_LESSONS) {
      const cards = l.num === 1 || l.num === 18;
      assert.equal(l.interaction.kind, cards ? 'cards' : 'simulator', `${l.id}: interaction kind`);
      // Lesson 20 runs on the service-bench case page: its hands-on work is CASE_20's jobs, not task lines.
      if (l.num === 20) assert.deepEqual(l.interaction.kind === 'simulator' ? l.interaction.controls : null, CASE_20.controls, 'Lesson 20 and its case list the same controls');
      // A bench lesson's task lines are proved by its bench's states, so they are written with the bench: the rule
      // holds from the moment the bench is registered (pages/registry.tsx), which is when the lab screen lists the lesson.
      else if (!cards && REGISTERED.has(l.num)) assert.ok((l.task?.length ?? 0) >= 2, `${l.id}: a bench lesson has its task`);
      else if (!cards && l.task) assert.ok(l.task.length >= 2 && l.task.length <= 4, `${l.id}: a task has two to four lines`);
    }
  });

  it('ids are unique across the lab (checks, cards, states, task lines)', () => {
    const ids: string[] = [];
    for (const l of ELECTRONICS_LESSONS) {
      ids.push(...l.checks.map((q) => q.id), ...(l.task ?? []).map((t) => t.id));
      if (l.interaction.kind === 'cards') ids.push(...l.interaction.cards.map((c) => c.id));
      else ids.push(...l.interaction.states.map((s) => s.id));
    }
    const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
    assert.deepEqual(dup, []);
  });

  it('a glossary chip is never the bare word "Transformer" (that card is an unrelated term)', () => {
    for (const l of ELECTRONICS_LESSONS) assert.ok(!l.glossary.includes('Transformer'), l.id);
    for (const c of ELECTRONICS_CASES) assert.ok(!c.glossary.includes('Transformer'), c.id);
  });
});

describe('Electronics Workbench: the case benches', () => {
  for (const c of ELECTRONICS_CASES) {
    it(`${c.id} meets the case standard`, () => {
      assert.deepEqual(caseProblems(c), []);
    });
  }

  it('the three final cases bank their own units; Lesson 20 banks its lesson unit', () => {
    assert.deepEqual(ELECTRONICS_FINAL_CASES.map((c) => [c.id, c.unit]), Object.entries(CASE_UNITS));
    assert.equal(CASE_20.unit, ELECTRONICS_LESSON_UNITS.e20_troubleshooting[0]);
  });

  it('the lab has a job with no failed part and at least two stop-work jobs', () => {
    const jobs = ELECTRONICS_CASES.flatMap((c) => c.jobs);
    assert.ok(jobs.filter((j) => j.stopWork).length >= 2, 'stop-work jobs');
    // a no-fault job's right action replaces nothing: its action's words say so
    const noPart = ELECTRONICS_CASES.flatMap((c) => c.jobs.filter((j) => !j.stopWork).map((j) => c.actions.find((a) => a.id === j.actionId)?.text ?? '')).filter((t) => /replace nothing/i.test(t));
    assert.ok(noPart.length >= 1, 'a job whose right action replaces nothing');
  });

  it('a stop-work job asks for no readings and no verification', () => {
    for (const c of ELECTRONICS_CASES) for (const j of c.jobs.filter((x) => x.stopWork)) {
      assert.deepEqual(j.required, [], `${c.id}/${j.id}`);
      assert.deepEqual(j.verify, [], `${c.id}/${j.id}`);
    }
  });
});

describe('Electronics Workbench: completion units', () => {
  it('43 units: two per lesson and one per final case, no duplicates', () => {
    assert.equal(ELECTRONICS_UNITS.length, 43);
    assert.equal(new Set(ELECTRONICS_UNITS).size, 43);
    for (const l of ELECTRONICS_LESSONS) {
      assert.ok(ELECTRONICS_UNITS.includes(l.interaction.unit), `${l.id}: hands-on unit`);
      assert.ok(ELECTRONICS_UNITS.includes(l.checkUnit), `${l.id}: check unit`);
    }
    for (const c of ELECTRONICS_FINAL_CASES) assert.ok(ELECTRONICS_UNITS.includes(c.unit), `${c.id}: unit`);
  });

  it('the lab key is P12\'s tr_electronics_bench (owner 2026-12-20, E23) and equals the Training key [MD:D89]', () => {
    assert.equal(ELECTRONICS_LAB_KEY, 'tr_electronics_bench');
  });
});
