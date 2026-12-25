/**
 * Grounding & Electrical Fundamentals: pass 1 redo of 2026-12-14 (reader
 * G-TXT, fixer GD), the words in the lesson data and the screen guides.
 * One receipt for every finding that was applied; each fails if its fix is
 * taken back. Held, so not pinned: G-TXT-002 (readout names, needs a render)
 * and G-TXT-006 (trade words, owner question T11).
 *
 *   1. G-TXT-001: a caption says only what is drawn;
 *   2. G-TXT-003: Lesson 10's A / B step no longer names LISTEN as its target;
 *   3. G-TXT-004: no spaced long dash as sentence punctuation in the capstone;
 *   4. G-TXT-005: curly quotes in the learner text of Lessons 7 and 9 to 12;
 *   5. G-TXT-007 … 018: the reworded lines, and the old wording gone.
 *
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = process.cwd();
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');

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
type AnyRec = Record<string, any>;

const LESSONS: AnyRec[] = [];
for (let n = 1; n <= 12; n++) {
  const nn = String(n).padStart(2, '0');
  LESSONS.push((await import(`${G}data/lesson${nn}.ts`))[`LESSON_${nn}`]);
}
const CAP = await import(`${G}data/capstone.ts`);
const GUIDES: Record<string, AnyRec> = {
  ...(await import(`${G}groundingScreenGuides.ts`)).GROUNDING_SCREEN_GUIDES,
  ...(await import(`${G}groundingScreenGuidesA.ts`)).GROUNDING_SCREEN_GUIDES_A,
  ...(await import(`${G}groundingScreenGuidesB.ts`)).GROUNDING_SCREEN_GUIDES_B,
  ...(await import(`${G}groundingScreenGuidesC.ts`)).GROUNDING_SCREEN_GUIDES_C,
};
const { GROUNDING_WALKS } = await import(`${G}pages/groundingGuides.ts`);
const TREE = await import(`${G}art/faultTree/geometry.ts`);
const L3 = await import(`${G}art/distribution/model.ts`);
const { L03_EQUIPMENT } = await import(`${G}engine/evaluateDistribution.ts`);
const M6 = await import(`${G}art/balanced/model.ts`);

const lesson = (n: number): AnyRec => LESSONS[n - 1];
const all = (n: number): string => JSON.stringify(lesson(n));
const stepOf = (n: number, id: string): AnyRec => lesson(n).walkthrough.find((s: AnyRec) => s.id === id);
const capText = (): string => JSON.stringify(CAP);
const guideText = (): string => JSON.stringify(GUIDES);
const has = (hay: string, needle: string) => assert.ok(hay.includes(JSON.stringify(needle).slice(1, -1)), `missing: ${needle}`);
const gone = (hay: string, needle: string) => assert.ok(!hay.includes(JSON.stringify(needle).slice(1, -1)), `still there: ${needle}`);
/** Every string of a value, however deep. */
function strings(v: unknown, out: string[] = []): string[] {
  if (typeof v === 'string') out.push(v);
  else if (Array.isArray(v)) for (const x of v) strings(x, out);
  else if (v && typeof v === 'object') for (const x of Object.values(v)) strings(x, out);
  return out;
}

describe('1. G-TXT-001: the captions of Lessons 11 and 12 say only what is drawn', () => {
  it('Lesson 11: no "case panels"; the last box of the tree is named, as drawn', () => {
    const c = lesson(11).figure.caption as string;
    assert.ok(c.endsWith('“no hazard” leads to evidence and one-variable tests. The last box is verify and document.'), c);
    gone(all(11), 'Case panels');
    assert.doesNotMatch(c, /touching gear/);
    assert.ok(TREE.LABELS.some((l: AnyRec) => l.text === 'VERIFY AND DOCUMENT'), 'the box the caption names is in the drawing');
  });
  it('Lesson 12: no "scenario panels", no person "shown"', () => {
    const c = lesson(12).figure.caption as string;
    assert.ok(c.endsWith('plus an emergency card and a report card.'), c);
    gone(all(12), 'Scenario panels');
    gone(all(12), 'any person shown');
  });
});

describe('2. G-TXT-003: Lesson 10, the A / B step', () => {
  it('the data step has no LISTEN target (its DO is "pick A, then B"); the finished guide still counts A, then B', () => {
    const s = stepOf(10, 'listen_b');
    assert.equal(s.target, undefined);
    assert.equal(s.do, 'Tap A / B and pick “A · clean”. Then pick “B · noisy”.');
    for (const st of lesson(10).walkthrough) assert.notEqual(st.target?.control, 'listen', st.id);
    const w = (GROUNDING_WALKS as AnyRec)[10].steps.find((x: AnyRec) => x.id === 'ge.10.listen_b');
    assert.ok(JSON.stringify(w.done).includes('{"seq":[{"param":"ab","eq":"a"},{"param":"ab","eq":"b"}]}'), JSON.stringify(w.done));
    assert.equal(w.needsSound, undefined);
  });
  it('the file header no longer says hold-to-enable or needsSound', () => {
    const src = read(`${GP}data/lesson10.ts`);
    assert.doesNotMatch(src, /hold-to-enable/);
    assert.doesNotMatch(src, /carry needsSound/);
  });
});

describe('3. G-TXT-004: the capstone uses no spaced long dash as sentence punctuation', () => {
  it('no learner string of the capstone holds " — "', () => {
    const bad = strings(CAP).filter((t) => t.includes(' — '));
    assert.deepEqual(bad, []);
  });
  it('the 21 lines read as sentences (a sample of each kind of repair)', () => {
    const t = capText();
    has(t, 'The buzz is not the main problem: the shock is.');
    has(t, 'Keep using it. It powers up and sounds fine, so the pin isn’t needed for this amp');
    has(t, 'Split the loads so each circuit stays within its weakest rating. For example, move the subwoofer and the lighting to circuit B');
    has(t, 'That moves an unknown problem, maybe a faulty unit, onto a circuit no one has checked,');
    has(t, 'isolated at its source (by you only if you are authorized and can do it without going near the water), then report it');
    has(t, 'Leave every power cord’s ground intact and fix the signal path, for example with a purpose-built isolator on the laptop feed'); // B1 2026-12-23
    has(t, 'The unit’s label reads “AC 120 V ~ 60 Hz”, with no voltage switch and no 100–240 V marking.');
    has(t, 'Send a unit rated for their supply (for example one marked 100–240 V, 50/60 Hz, with a correct local cord), or have them use local equipment');
    has(t, 'are also joined by the XLR shields: a ground loop.');
    has(t, 'It is a defect. Use cheater adapters (adapters that leave out the ground pin) on the amps');
  });
});

describe('4. G-TXT-005: curly quotes in the learner text of Lessons 7 and 9 to 12', () => {
  for (const n of [7, 9, 10, 11, 12]) {
    it(`Lesson ${n}: no straight apostrophe or straight double quote in any learner string`, () => {
      const bad = strings(lesson(n)).filter((t) => /['"]/.test(t) && /\s/.test(t));
      assert.deepEqual(bad, []);
    });
  }
  it('samples', () => {
    has(all(7), 'keeps you from “fixing” noise');
    assert.equal(lesson(7).moreDetail?.some?.((d: AnyRec) => d.title === 'The “pin 1 problem”') ?? all(7).includes('The “pin 1 problem”'), true);
    has(all(9), 'Only for the power cable’s sake; the balanced audio is already protected');
    has(all(10), 'A steady “shhh” gets louder every time the preamp gain goes up.');
    has(all(12), 'Just “fixed”, with the date and your name; the details do not matter once the system works again');
  });
});

describe('5. G-TXT-007 … 018: the reworded lines', () => {
  it('007: the EQUIPMENT line of the Lesson 3 guide, and it is what a tap does', () => {
    has(guideText(), 'Tap a card to put it on the circuit shown on the CIRCUIT control (A or B); the card is also selected. UNPLUG with the selected card’s name (for example UNPLUG SUBWOOFER) unplugs that card, and UNPLUG ALL unplugs every card.');
    gone(guideText(), 'on the circuit CIRCUIT names');
    const p = L3.tapCard(L3.pickCircuit(L3.START.placing, 'B'), L03_EQUIPMENT[0].id);
    assert.equal(p.placements[L03_EQUIPMENT[0].id], 'B');
    assert.equal(p.selected, L03_EQUIPMENT[0].id);
    assert.deepEqual(L3.unplugAll(p).placements, {});
  });
  it('008: the two chip names are quoted, and they are the chips’ own labels', () => {
    has(guideText(), 'try “RATED SPEAKER CABLE”, then “INSTRUMENT CABLE, THEN DI, THEN XLR”.');
    const labels = JSON.stringify(M6);
    has(labels, 'RATED SPEAKER CABLE');
    has(labels, 'INSTRUMENT CABLE, THEN DI, THEN XLR');
  });
  it('009: Lesson 12 has ten cards and the guide counts them that way', () => {
    has(guideText(), 'JOB AND SCENARIO CARDS: ten cards. Four run from setup to shutdown, four are scenarios (rehearsal room, studio, venue, outdoor event), then come the emergency and the report.');
    gone(guideText(), 'ten cards from setup to shutdown, then');
    const titles: string[] = lesson(12).interaction.cards.map((c: AnyRec) => c.title);
    assert.equal(titles.length, 10);
    assert.equal(titles.filter((t) => /^(Before|During|Shutdown)/.test(t)).length, 4);
    assert.equal(titles.filter((t) => /^(Rehearsal room|Studio|Venue|Outdoor event):/.test(t)).length, 4);
    assert.ok(titles.some((t) => t.startsWith('Emergency:')) && titles.includes('The report'));
  });
  it('010: the four fault types are set apart', () => {
    has(all(5), 'Fault types: an overload (too much current through healthy wiring); a short between line and neutral (or between two line conductors, on systems that have more than one); a line-to-chassis fault (the line conductor touching the metal case); and leakage (a small current escaping along a path it should not take).');
  });
  it('011, 012: Lesson 12, the floor box and "outlets"', () => {
    has(all(12), 'a floor box (a power outlet set into the floor) that nobody has cleared you to use.');
    gone(all(12), 'nobody has told you that you may use');
    has(all(12), 'never from free outlets.');
    gone(all(12), 'free sockets');
  });
  it('013, 014: the capstone, the phantom order and "this lab"', () => {
    has(capText(), 'then turn phantom back on in the order the mixer’s and the mic’s manuals give');
    gone(capText(), 'in the mixer’s and mic’s order');
    has(capText(), 'using one is not a rescue method this lab teaches.');
    gone(capText(), 'this course');
  });
  it('015: Lesson 7 names the readout that reads POWERED', () => {
    assert.equal(stepOf(7, 'tap_phantom_powered').notice, '+48 V goes out on pins 2 and 3, and the DC arrows return on pin 1. PHANTOM reads POWERED.');
    assert.match(read(`${GP}pages/Lesson07Page.tsx`), /k: 'PHANTOM', v: powered \? 'POWERED' : 'NO POWER'/);
  });
  it('016: Lesson 8, no remembered reference without its setting', () => {
    assert.equal(stepOf(8, 'tap_healthy').notice, 'Arrows run around the loop, but the noise meter reads NEGLIGIBLE: no hum would be heard.');
    assert.equal(stepOf(8, 'tap_second_path').notice, 'A laptop on its charger adds a new loop through its USB cable. LOOP PATHS goes from NONE to 1, and the meter rises from NEGLIGIBLE to SOME HUM REMAINS.');
    assert.ok(lesson(8).interaction.states.some((s: AnyRec) => s.label === 'Susceptible system'), 'the scenario the screen guide names is a real key label');
    for (const id of ['tap_healthy', 'tap_second_path']) assert.ok(stepOf(8, id).notice.length <= 200, id);
  });
  it('017: Lesson 9, the ROUTES list has one button per card, named as the cards are', () => {
    const t = lesson(9).tour.find((c: AnyRec) => c.id === 't_list').says as string;
    assert.equal(t, 'The ROUTES list has one button for each card: Routes A to D, the long line from the stage, “No allowed route” and the coiled power reel.');
    const titles: string[] = lesson(9).interaction.cards.map((c: AnyRec) => c.title);
    assert.equal(titles.length, 7);
    assert.equal(titles.filter((x) => /^Route [A-D]: /.test(x)).length, 4); // a colon since 2026-12-15 (owner answer C9)
    assert.ok(titles.includes('No allowed route') && titles.includes('The coiled power reel') && titles.some((x) => x.startsWith('A long line from the stage')));
  });
  it('018: Lesson 4, the CLASS II step states the whole rule, as the state text does', () => {
    const notices: string[] = lesson(4).walkthrough.map((s: AnyRec) => s.notice);
    assert.ok(notices.includes('This device has no PE conductor, and it does not need one: its live parts are kept behind two layers of insulation, or one reinforced layer.'));
    has(all(4), 'Two layers of insulation, or one reinforced layer, keep live parts away from anything you can touch');
  });
});
