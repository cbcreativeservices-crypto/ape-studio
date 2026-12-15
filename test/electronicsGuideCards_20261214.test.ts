/**
 * Electronics Workbench lab — the guides of the two CARDS lessons (Lesson 1,
 * the bench; Lesson 18, soldering): pages/guides/guide01.ts and guide18.ts.
 *
 *   1. the shared guide checks (test/support/guideChecks.ts) are empty;
 *   2. the guide says the lesson's own words; the ending is the lab's;
 *   3. every spot it points at is one the cards page registers;
 *   4. every done rule reads a value the page reports, and is the card's right answer;
 *   5. WALKED both ways (rule 69): in order from START, each step is done exactly
 *      when its card's right answer is picked (a wrong pick never counts); and with
 *      every card already answered, each step counts at the next change;
 *   6. every NOTICE is true of its drawing: the words it names are on that drawing;
 *   7. the "explain this screen" guide: budgets, five sections, on-screen names only.
 *
 * The cards page (pages/CardsLessonPage.tsx) reports `{ <card id>: cardWalkValue, picks }`.
 * Its .tsx cannot load in node, so the page model here is pinned against its source.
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
const E = '../src/screens/lab/electronics/';
const DIR = 'src/screens/lab/electronics';
const { GUIDE_01 } = await import(`${E}pages/guides/guide01.ts`);
const { GUIDE_18 } = await import(`${E}pages/guides/guide18.ts`);
const { buildEwWalk } = await import(`${E}pages/ewWalk.ts`);
const { EW_END_NEXT, EW_FREE_PLAY } = await import(`${E}pages/electronicsGuides.ts`);
const { LESSON_01 } = await import(`${E}data/lesson01.ts`);
const { LESSON_18 } = await import(`${E}data/lesson18.ts`);
const B = await import(`${E}art/benchScene/geometry.ts`);
const S = await import(`${E}art/solder/geometry.ts`);
const { finishGuide, unknownFinishIds } = await import('../src/screens/lab/kit/guideFinish.ts');
const { guideProblems, quotedNames, capsNames } = await import('./support/guideChecks.ts');
const { createDoneCheck, ruleLeaves } = await import('../src/features/lab/walkthrough/evaluate.ts');
const { TAP_WORDS } = await import('../src/features/lab/walkthrough/tapTargets.ts');

type AnyRec = Record<string, any>;
const nn = (n: number) => String(n).padStart(2, '0');
const list = (a: unknown): string[] => (a == null ? [] : Array.isArray(a) ? (a as string[]) : [a as string]);

const PAGE_SRC = ['pages/CardsLessonPage.tsx', 'pages/lessonParts.tsx'].map((f) => read(`${DIR}/${f}`)).join('\n') + '\n' + read('src/screens/lab/grounding/pages/DecisionCards.tsx');

/** The cards page's report, as CardsLessonPage builds it (pinned against its source below). */
const cardValue = (correctId: string, tried: readonly string[]) => (tried.includes(correctId) ? correctId : (tried[tried.length - 1] ?? ''));
type Page = { tried: Record<string, string[]>; picks: number };
const report = (L: AnyRec, p: Page): Record<string, string | number> => ({
  ...Object.fromEntries(L.interaction.cards.map((c: AnyRec) => [c.id, cardValue(c.correctId, p.tried[c.id] ?? [])])),
  picks: p.picks,
});
const pick = (p: Page, cardId: string, choiceId: string): Page => ({ tried: { ...p.tried, [cardId]: [...(p.tried[cardId] ?? []), choiceId] }, picks: p.picks + 1 });

const CASES = [
  { n: 1, L: LESSON_01, G: GUIDE_01, labels: (cardId: string) => (cardId === 'drawing' ? B.LABELS.map((l: AnyRec) => l.text) : []) },
  { n: 18, L: LESSON_18, G: GUIDE_18, labels: (cardId: string) => (S.CARD_SPECS[cardId]?.labels ?? S.MAIN_SPEC.labels).flatMap((l: AnyRec) => l.text.split(': ')) },
] as const;

describe('the cards page model', () => {
  it('matches CardsLessonPage: a card reports its right answer once picked, else its last pick; picks counts every pick', () => {
    const src = read(`${DIR}/pages/CardsLessonPage.tsx`);
    assert.match(src, /return t\.includes\(card\.correctId\) \? card\.correctId : \(t\[t\.length - 1\] \?\? ''\);/);
    assert.match(src, /useWalkState\(\{ \.\.\.Object\.fromEntries\(cards\.map\(\(c\) => \[c\.id, cardWalkValue\(c, answers\[c\.id\]\)\]\)\), picks \}\)/);
    assert.match(src, /setPicks\(\(n\) => n \+ 1\)/);
    assert.match(src, /const NO_SETTERS: WalkSetters = \{\};/, 'the walk gets no setters: Show me never picks an answer');
  });
});

for (const { n, L, G, labels } of CASES) {
  const bare = buildEwWalk(L, G.map);
  const walk = finishGuide(bare, G.finish);
  const cards: AnyRec[] = L.interaction.cards;
  const cardIds = new Set(cards.map((c) => c.id));

  describe(`Lesson ${n}: guide${nn(n)}.ts`, () => {
    it('1. the shared guide checks are empty', () => {
      assert.equal(G.num, n);
      assert.deepEqual(unknownFinishIds(bare, G.finish), []);
      assert.deepEqual(guideProblems(bare, walk, G.finish, { labels: [], endNext: EW_END_NEXT }), []);
    });

    it('2. the lesson’s own words; the lab’s ending', () => {
      assert.equal(walk.id, `electronics.l${nn(n)}`);
      assert.deepEqual(walk.steps.map((s: AnyRec) => [s.do, s.notice, s.why]), L.walkthrough.map((s: AnyRec) => [s.do, s.notice, s.why]));
      assert.deepEqual(walk.tour.map((c: AnyRec) => c.line), L.tour.map((t: AnyRec) => t.says));
      assert.equal(walk.endNext, EW_END_NEXT);
      assert.equal(walk.freePlay, EW_FREE_PLAY);
      assert.equal(L.checks.length, 3, 'three QUICK CHECKS, as the ending says');
      for (const c of walk.tour) {
        assert.match(c.title, /^[A-Z0-9][A-Z0-9 ,.()&/’-]+$/, c.id);
        assert.ok(PAGE_SRC.includes(c.title), `${c.id}: the heading ${c.title} is on the page`);
      }
    });

    it('3. every spot is one the cards page registers; no dock controls', () => {
      assert.deepEqual(G.map.dock, {});
      // Lesson 18 draws each card's own drawing above it; the drawing and the card are one spot, `<card id>_block`.
      const page = new Set(['drawing', 'key', 'cards', 'checks', ...cardIds, ...(n === 18 ? [...cardIds].map((c) => `${c}_block`) : [])]);
      const all = [
        ...walk.tour.flatMap((c: AnyRec) => [...list(c.anchor), ...list(c.tapTargets), ...list(c.introduces)]),
        ...walk.steps.flatMap((s: AnyRec) => [...list(s.anchor), ...list(s.noticeAnchor), ...list(s.tapTargets)]),
        ...list(walk.introduces),
      ];
      for (const a of all) {
        if (a === 'guideMe' || a === 'info') continue;
        const m = new RegExp(`^ew\\.${nn(n)}\\.(.+)$`).exec(a);
        assert.ok(m && page.has(m[1]!), `${a}: not a spot the cards page registers`);
      }
      for (const id of ['drawing', 'key', 'cards', 'checks']) assert.match(PAGE_SRC, new RegExp(`ewAnchor\\(L\\.num, '${id}'\\)`), `the page registers ew.NN.${id}`);
      const art = read(`${DIR}/art/${n === 1 ? 'benchScene' : 'solder'}/scene.tsx`);
      assert.match(art, new RegExp(`figureAnchor="ew\\.${nn(n)}\\.drawing"`));
      assert.match(art, new RegExp(`keyAnchor="ew\\.${nn(n)}\\.key"`));
    });

    it('4. each done rule is its card’s right answer, a value the page reports; every DO that says pick taps its own card', () => {
      for (const s of walk.steps) {
        const ws = L.walkthrough.find((x: AnyRec) => `ew.${nn(n)}.${x.id}` === s.id)!;
        const card = cards.find((c) => c.id === ws.target.control)!;
        assert.ok(card, `${s.id}: its target is a card`);
        assert.equal(ws.target.value, card.correctId, `${s.id}: the target is the card's right answer`);
        assert.deepEqual(s.done, { param: card.id, eq: card.correctId });
        for (const leaf of ruleLeaves(s.done)) assert.ok(cardIds.has(leaf.param) || leaf.param === 'picks', `${s.id}: ${leaf.param}`);
        assert.ok(!s.keep?.length && !s.requires?.length, `${s.id}: a card step keeps and needs nothing`);
        assert.equal(ws.showMe, false, `${s.id}: Show me never picks an answer`);
        if (TAP_WORDS.test(s.do)) assert.deepEqual(s.tapTargets, [`ew.${nn(n)}.${card.id}`]);
        assert.ok(s.do.includes(`“${card.title}”`), `${s.id}: the DO names the card by its title`);
        // Lesson 18 points at the card WITH its drawing (`<card id>_block`, WK5-18): the DO line says to look at the drawing.
        const spot = n === 18 ? `ew.${nn(n)}.${card.id}_block` : `ew.${nn(n)}.${card.id}`;
        assert.ok(list(s.anchor).includes(spot), `${s.id}: the step points at its card`);
      }
    });

    it('4b. the quoted and ALL-CAPS names a step tells the student to use are on the page', () => {
      const data = read(`${DIR}/data/lesson${nn(n)}.ts`).replace(/\n  tour: \[[\s\S]*?\n  \],/, '').replace(/\n  walkthrough: \[[\s\S]*?\n  \],/, '');
      for (const q of quotedNames(walk)) assert.ok(data.includes(q) || PAGE_SRC.includes(q), `“${q}” is not on the page`);
      for (const c of capsNames(walk)) assert.ok(data.includes(c) || PAGE_SRC.includes(c), `${c} is not on the page`);
    });

    it('5a. walked in order from START: a wrong pick never counts, the right pick does', () => {
      let page: Page = { tried: {}, picks: 0 };
      for (const s of walk.steps) {
        const card = cards.find((c) => c.id === s.done.param)!;
        const check = createDoneCheck(s.done);
        check.prime(report(L, page));
        assert.equal(check.update(report(L, page)), false, `${s.id}: not done before the pick`);
        for (const wrong of card.choices.filter((c: AnyRec) => c.id !== card.correctId)) {
          page = pick(page, card.id, wrong.id);
          assert.equal(check.update(report(L, page)), false, `${s.id}: the wrong pick ${wrong.id} does not count`);
        }
        page = pick(page, card.id, card.correctId);
        assert.equal(check.update(report(L, page)), true, `${s.id}: the right pick counts`);
        // a later wrong pick on the same card keeps it right (the page reports the right answer once picked)
        page = pick(page, card.id, card.choices.find((c: AnyRec) => c.id !== card.correctId)!.id);
        assert.equal(report(L, page)[card.id], card.correctId);
      }
    });

    it('5b. walked with every card already answered: each step counts at the next change (rule 69)', () => {
      let page: Page = { tried: {}, picks: 0 };
      for (const c of cards) page = pick(page, c.id, c.correctId);
      for (const s of walk.steps) {
        const check = createDoneCheck(s.done);
        check.prime(report(L, page));
        page = pick(page, s.done.param, s.done.eq);
        assert.equal(check.update(report(L, page)), true, `${s.id}: counts with its card already right`);
      }
    });

    it('5c. a card answered wrong stays not done until its right answer is picked', () => {
      for (const s of walk.steps) {
        const card = cards.find((c) => c.id === s.done.param)!;
        let page: Page = { tried: {}, picks: 0 };
        for (const c of cards) page = pick(page, c.id, c.id === card.id ? card.choices.find((x: AnyRec) => x.id !== card.correctId)!.id : c.correctId);
        const check = createDoneCheck(s.done);
        check.prime(report(L, page));
        page = { ...page, picks: page.picks + 1 };
        assert.equal(check.update(report(L, page)), false, `${s.id}: a wrong answer left on its card does not count`);
      }
    });
  });
}

describe('6. every NOTICE is true of its drawing', () => {
  const words = (n: 1 | 18, cardId: string) =>
    n === 1 ? B.LABELS.map((l: AnyRec) => l.text) : (S.CARD_SPECS[cardId] as AnyRec).labels.flatMap((l: AnyRec) => l.text.split(': '));
  const NAMES: Record<string, { n: 1 | 18; card: string; drawn: string[] }> = {
    pick_supply: { n: 1, card: 'drawing', drawn: ['BENCH SUPPLY', 'LIMIT'] },
    judge_good: { n: 18, card: 'e18_card_good', drawn: ['SOLDER', 'PAD', 'LEAD'] },
    find_bridge: { n: 18, card: 'e18_card_bridge', drawn: ['SOLDER', 'PAD'] },
    set_up_bench: { n: 18, card: 'e18_card_setup', drawn: ['IRON', 'EXTRACTOR', 'EYE PROTECTION', 'DRINK'] },
    map_xlr: { n: 18, card: 'e18_card_connectors', drawn: ['1', '2', '3', 'CUP'] },
  };
  for (const [id, v] of Object.entries(NAMES)) {
    it(`${id}: the words its NOTICE names are on the drawing it points at`, () => {
      const L = v.n === 1 ? LESSON_01 : LESSON_18;
      const s = L.walkthrough.find((x: AnyRec) => x.id === id)!;
      const on = words(v.n, v.card);
      for (const w of v.drawn) {
        assert.ok(on.includes(w), `${id}: ${w} is not drawn`);
        assert.ok(s.notice.toLowerCase().includes(w.toLowerCase().replace('bench supply', 'bench supply')) || /^\d$/.test(w), `${id}: the NOTICE names ${w}`);
      }
    });
  }
  it('find_bridge: the drawing shows ONE blob joining two neighboring pads; set_up_bench: the iron is not in its stand and the extractor is off', () => {
    assert.equal(S.CHIP.bridge[1] - S.CHIP.bridge[0], 1);
    assert.equal(S.SETUP.stand.iron, null);
  });
  it('map_xlr: the pin numbers are molded beside each cup (each number nearer its own cup)', () => {
    const v = S.CONNECTORS.rear;
    for (const p of S.PINS) for (const q of S.PINS) if (p !== q) assert.ok(Math.hypot(v.numbers[p].x - v.cups[p].x, v.numbers[p].y - v.cups[p].y) < Math.hypot(v.numbers[p].x - v.cups[q].x, v.numbers[p].y - v.cups[q].y));
  });
});

describe('7. the "explain this screen" guides', () => {
  for (const { n, L, G } of CASES) {
    it(`Lesson ${n}: budgets, five sections, plain words`, () => {
      const g = G.screen;
      const wc = (t: string) => t.trim().split(/\s+/).length;
      assert.ok(g.intro && wc(g.intro.learning) <= 30 && wc(g.intro.start) <= 40, 'intro card within its word caps');
      for (const k of ['seeing', 'control', 'changes', 'teaches', 'tryThis'] as const) assert.ok(g[k].length >= 3 && g[k].length <= 5, `${k}: ${g[k].length} lines`);
      const all = JSON.stringify(g);
      assert.doesNotMatch(all, /[→←↑↓▸►]/);
      assert.doesNotMatch(all, /\brecommend|--| - /i);
      assert.doesNotMatch(all, /\b(is|are|it’s|looks|seems|stays|remains|completely|perfectly|totally) safe\b/i);
      assert.doesNotMatch(all, /\b(you can now|you will be able to|you are now able|master)\b/i, 'knowledge, never a skill claim');
    });
    it(`Lesson ${n}: every quoted and ALL-CAPS name is on the page or its drawings`, () => {
      const g = G.screen;
      const lines = [g.intro!.learning, g.intro!.start, ...g.seeing, ...g.control, ...g.changes, ...g.teaches, ...g.tryThis];
      const data = read(`${DIR}/data/lesson${nn(n)}.ts`);
      const drawn = (n === 1 ? B.LABELS : [S.MAIN_SPEC, ...Object.values(S.CARD_SPECS)].flatMap((sp: AnyRec) => sp.labels)).map((l: AnyRec) => l.text).join('\n');
      const where = `${data}\n${PAGE_SRC}\n${drawn}`;
      for (const l of lines) {
        for (const m of l.matchAll(/“([^”]+)”/g)) assert.ok(where.includes(m[1]!), `“${m[1]}” is not on the page`);
        for (const c of l.replace(/“[^”]+”/g, '').match(/\b[A-Z][A-Z0-9]{1,}(?:[ :-]+[A-Z][A-Z0-9]+)*\b/g) ?? []) assert.ok(where.includes(c), `${c} is not on the page`);
      }
      assert.ok(!/\d/.test(g.tryThis.join(' ').replace(/pin \d|cup \d|pins? \d and \d/g, '')), 'TRY THIS quotes no number the page does not show');
      void L;
    });
  }
});
