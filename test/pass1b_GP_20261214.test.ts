/**
 * Pass-1 redo on Fable (owner 2026-12-14: "Yes, redo pass 1") — fixer GP: Grounding lab pages + audio.
 * Findings: side-session notes PASS1B_G-CODE.md.
 *
 *   G-CODE-002  Lesson 9: the routing model's words show only once a card is answered CORRECTLY (a wrong
 *               pick showed HIGHER RISK / LOWER RISK, which is the first word of the right answer).
 *   G-CODE-003  Lesson 10: a stopped LISTEN press returns at once, so a third quick tap is not swallowed
 *               by the press latch while the first clip is still being written.
 *   G-CODE-005  Lesson 9: with a card open under the stage plan, the box under the ROUTES list says where
 *               the card is, and the drawing's caption stays directly under the drawing.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
/** Source with comments stripped: a word in a comment proves nothing. */
const code = (p: string) =>
  read(p)
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

// Some lab files import without extensions (the calc tests' hook).
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const G = '../src/screens/lab/grounding/';
const GP = 'src/screens/lab/grounding/';

const { LESSON_09 } = await import(`${G}data/lesson09.ts`);
const { modelFor, openUnderPlanLine, L09_BALANCE_CARD } = await import(`${G}pages/lesson09Model.ts`);
const { L09_ROUTES, L09_BALANCE_OPTIONS, evaluateRouting } = await import(`${G}engine/evaluateRouting.ts`);
const { createStoppableWait } = await import(`${G}audio/stoppableWait.ts`);
const { createInFlightLatch } = await import('../src/lib/latch.ts');

type Card = { id: string; title: string; correctId: string; choices: { id: string; text: string }[] };
const CARDS: Card[] = LESSON_09.interaction.cards;
const tick = () => new Promise<void>((r) => setTimeout(r, 0));

describe('G-CODE-002 · Lesson 9: the routing model speaks once the card is answered correctly', () => {
  const routeCards = CARDS.filter((c) => c.id !== L09_BALANCE_CARD);

  it('the lesson still has its seven cards, six of them with one route each', () => {
    assert.equal(CARDS.length, 7);
    assert.equal(routeCards.length, 6);
    for (const c of routeCards) assert.ok(L09_ROUTES[c.id], `${c.id} has a route preset`);
  });
  it('no pick: nothing', () => {
    for (const c of CARDS) assert.equal(modelFor(c, {}), null, c.id);
  });
  it('THE BUG: a wrong pick on a route card showed the model’s words; now it shows nothing', () => {
    for (const c of routeCards) {
      for (const wrong of c.choices.filter((x) => x.id !== c.correctId)) {
        assert.equal(modelFor(c, { [c.id]: [wrong.id] }), null, `${c.id} after only “${wrong.id}”`);
      }
      // every wrong choice tried, the right one not yet
      const allWrong = c.choices.filter((x) => x.id !== c.correctId).map((x) => x.id);
      assert.equal(modelFor(c, { [c.id]: allWrong }), null, `${c.id} after every wrong choice`);
    }
  });
  it('the right pick (first, or after wrong ones) shows the route’s own result', () => {
    for (const c of routeCards) {
      const want = evaluateRouting(L09_ROUTES[c.id]);
      assert.deepEqual(modelFor(c, { [c.id]: [c.correctId] }), want, c.id);
      const wrong = c.choices.find((x) => x.id !== c.correctId)!.id;
      assert.deepEqual(modelFor(c, { [c.id]: [wrong, c.correctId] }), want, `${c.id} wrong then right`);
    }
  });
  it('why it mattered: on Routes A to D the right choice begins with the model’s word', () => {
    // If this stops being true the rule is still right, but the reason in the comment should be reread.
    const a = CARDS.find((c) => c.id === 'l09_card_parallel')!;
    const right = a.choices.find((x) => x.id === a.correctId)!.text;
    assert.match(right, /^Higher risk/i);
    assert.equal(evaluateRouting(L09_ROUTES[a.id]).risk, 'higher');
  });
  it('the balance card keeps showing the option that was picked (each answer is a routing option)', () => {
    const b = CARDS.find((c) => c.id === L09_BALANCE_CARD)!;
    for (const ch of b.choices) {
      const opt = L09_BALANCE_OPTIONS[ch.id];
      assert.ok(opt, `${ch.id} is a routing option`);
      assert.deepEqual(modelFor(b, { [b.id]: [ch.id] }), evaluateRouting(opt), ch.id);
    }
    // once the right one is found it stays, whatever is tapped after
    const wrong = b.choices.find((x) => x.id !== b.correctId)!.id;
    assert.deepEqual(modelFor(b, { [b.id]: [b.correctId, wrong] }), evaluateRouting(L09_BALANCE_OPTIONS[b.correctId]));
  });
  it('RATCHET: the page’s footer and the RISK LABEL box both read the one rule', () => {
    const p = code(`${GP}pages/Lesson09Page.tsx`);
    assert.match(p, /import \{ modelFor, openUnderPlanLine \} from '\.\/lesson09Model';/);
    assert.doesNotMatch(p, /function modelFor|evaluateRouting\(|L09_ROUTES|L09_BALANCE_OPTIONS/, 'no second copy of the rule in the page');
    assert.match(p, /const res = open \? modelFor\(open, answers\) : null;/);
    assert.match(p, /const res = modelFor\(card, answers\);/);
    // The hint under an open card with no risk words yet stays true after a wrong pick too
    // (audit pass 2 again, G2-C-005: it names the right answer).
    assert.match(p, /`\$\{shortName\(open\.id\)\}: the right answer shows its risk\.`/); // shortened 2026-12-15 (owner answer F7)
    assert.doesNotMatch(p, /answer its card to see the risk words/);
  });
});

describe('G-CODE-005 · Lesson 9: a card open under the stage plan', () => {
  it('the line under the ROUTES list names the card and says where it is', () => {
    assert.equal(openUnderPlanLine('Route A: along the lighting feeder'), '“Route A: along the lighting feeder” is open under the stage plan.');
    for (const c of CARDS) assert.ok(openUnderPlanLine(c.title).includes(c.title));
  });
  it('RATCHET: the page hands that line to the list, and the card comes after the caption', () => {
    const p = code(`${GP}pages/Lesson09Page.tsx`);
    assert.match(p, /openElsewhere=\{underPlan\}\s*elsewherePrompt=\{open \? openUnderPlanLine\(open\.title\) : undefined\}/);
    assert.match(p, /figure=\{<StagePlanFigure [^>]*\/>\}\s*afterCaption=\{open && underPlan \? <PickedCard /);
    const d = code(`${GP}pages/DecisionCards.tsx`);
    // THE DRAWING: the figure, its caption, then whatever the page adds.
    assert.match(d, /\{figure\}\s*<Text style=\{styles\.p\}>\{L\.figure\.caption\}<\/Text>\s*\{afterCaption\}\s*<\/Section>/);
    assert.match(d, /<Text style=\{styles\.emptyText\}>\{elsewherePrompt \?\? pickPrompt\}<\/Text>/);
    // The slot under the list is plain while the card is elsewhere: the card's anchors exist once.
    assert.equal(d.split('<Anchored ids={[layout.slot, pin]}>').length - 1, 1);
  });
  it('the other pages that use the frame pass neither new prop (unchanged)', () => {
    for (const f of ['Lesson02Page.tsx', 'Lesson05Page.tsx', 'Lesson11Page.tsx', 'Lesson12Page.tsx']) {
      assert.doesNotMatch(code(`${GP}pages/${f}`), /afterCaption|elsewherePrompt/, f);
    }
    // BLessonPage.tsx left this list in the same pass: Safety Lessons 9 and 10 now use afterCaption too (S-CODE-004, test/pass1b_SA_20261214).
    for (const f of ['SafetyCardLessonPage.tsx', 'SafetyInspectorPage.tsx']) {
      assert.doesNotMatch(code(`src/screens/lab/safety/pages/${f}`), /afterCaption=|elsewherePrompt=/, f);
    }
  });
});

describe('G-CODE-003 · Lesson 10: a stopped LISTEN press returns at once', () => {
  it('a wait resolves with its promise when nothing stops it', async () => {
    const w = createStoppableWait();
    assert.equal(await w.wait(Promise.resolve(7)), 7);
    await assert.rejects(w.wait(Promise.reject(new Error('disk'))), /disk/);
  });
  it('cancel ends the wait now; the work behind it goes on and still finishes', async () => {
    const w = createStoppableWait();
    let finish!: (v: string) => void;
    const clip = new Promise<string>((r) => (finish = r));
    const waited = w.wait(clip);
    w.cancel();
    await assert.rejects(waited, /superseded/);
    finish('clip.wav');
    assert.equal(await clip, 'clip.wav', 'the clip is still written (it stays cached for the next press)');
  });
  it('cancel with nothing waiting, and cancel after a wait ended, do nothing', async () => {
    const w = createStoppableWait();
    w.cancel();
    assert.equal(await w.wait(Promise.resolve('a')), 'a');
    w.cancel();
    w.cancel();
    assert.equal(await w.wait(Promise.resolve('b')), 'b');
  });
  it('a new wait ends the one before it', async () => {
    const w = createStoppableWait();
    const never = new Promise<number>(() => {});
    const first = w.wait(never);
    const second = w.wait(Promise.resolve(2));
    await assert.rejects(first, /superseded/);
    assert.equal(await second, 2);
  });
  it('THE BUG, with the real press latch: on, off, on while the first clip is still being made', async () => {
    const latch = createInFlightLatch();
    const w = createStoppableWait();
    let finish!: () => void;
    const clip = new Promise<void>((r) => (finish = r)); // one cached clip, about a second to write
    let ran = 0;
    const press = () =>
      latch.run(async () => {
        ran++;
        try {
          await w.wait(clip);
          return true;
        } catch {
          return false;
        }
      });

    const tap1 = press(); // LISTEN on: the clip is being made
    await tick();
    assert.equal(latch.busy(), true);
    w.cancel(); // tap 2: LISTEN off (stop)
    assert.equal(await tap1, false);
    assert.equal(latch.busy(), false, 'the stopped press has returned: the latch is free before the clip exists');
    const tap3 = press(); // tap 3, straight away
    await tick();
    assert.equal(ran, 2, 'the third tap ran (it was refused by the latch before the fix)');
    finish();
    assert.equal(await tap3, true, 'and it gets the clip the first press started');
  });
  it('RATCHET: the player waits for its clip through the stoppable wait, and stop / a new press / close end it', () => {
    const h = code(`${GP}audio/humPlayer.ts`);
    assert.match(h, /import \{ createStoppableWait, type StoppableWait \} from '\.\/stoppableWait';/);
    assert.match(h, /const clip = await clipWait\.wait\(clipFor\(key, \(\) => humExample\(sound, region, ab\)\)\);\s*if \(!current\(\)\) throw new Error\('superseded'\);/);
    assert.match(h, /const stop = useCallback\(\(\) => \{\s*tokRef\.current\+\+;\s*clipWait\.cancel\(\);/);
    assert.match(h, /const t = \+\+tokRef\.current;\s*clipWait\.cancel\(\);/);
    assert.match(h, /aliveRef\.current = false;\s*tokRef\.current\+\+;\s*clipWait\.cancel\(\);/);
    assert.equal(h.match(/clipWait\.cancel\(\)/g)?.length, 3);
    // Nothing about how a sound starts changed: one fenced start, one play(), after "started".
    assert.equal(h.match(/startFenced\(\{/g)?.length, 1);
    assert.equal(h.match(/\.play\(\)/g)?.length, 1);
    assert.ok(h.indexOf('p.play()') > h.indexOf("fenced.status !== 'started'"));
    // The helper holds no sound and imports nothing.
    assert.doesNotMatch(code(`${GP}audio/stoppableWait.ts`), /^import /m);
  });
});
