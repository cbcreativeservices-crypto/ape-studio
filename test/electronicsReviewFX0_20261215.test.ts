/**
 * Electronics Workbench lab: the review fixes of 2026-12-15 for the two CARDS lessons (fixer FX0).
 * Lesson 1 "Meet the electronics workbench" (EX-A-001, EX-A-002, CG-1-002 to 007, CG-1-035) and
 * Lesson 18 "Soldering and connector workmanship" (EX-E-008, 009, 010, CG-4-011, CG-4-018).
 *
 * Each block pins one finding: it fails on the text before the fix and passes after it.
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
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

const E = '../src/screens/lab/electronics/';
const { LESSON_01 } = await import(`${E}data/lesson01.ts`);
const { LESSON_18 } = await import(`${E}data/lesson18.ts`);
const { GUIDE_01 } = await import(`${E}pages/guides/guide01.ts`);
const { buildEwWalk } = await import(`${E}pages/ewWalk.ts`);
const { finishGuide } = await import('../src/screens/lab/kit/guideFinish.ts');
const B = await import(`${E}art/benchScene/geometry.ts`);
const { learnerStrings } = await import('./support/electronicsLessonChecks.ts');

type AnyRec = Record<string, any>;
const cardsOf = (L: AnyRec): AnyRec[] => (L.interaction.kind === 'cards' ? L.interaction.cards : []);
const card = (L: AnyRec, id: string) => cardsOf(L).find((c) => c.id === id)!;
const check = (L: AnyRec, id: string) => L.checks.find((q: AnyRec) => q.id === id)!;
const choice = (item: AnyRec, id: string) => item.choices.find((c: AnyRec) => c.id === id)!;

describe('Lesson 1', () => {
  it('EX-A-001: the mat drains charge only through its ground cord, and a wrist strap drains the body', () => {
    const p4 = LESSON_01.points[3];
    assert.match(p4, /static-control mat, which drains charge only when its cord connects it to ground/);
    assert.match(p4, /You also wear a wrist strap \(a band around the wrist, also connected to ground\) that drains the charge from your body\./);
    const mat = LESSON_01.figure.key.find((k: string) => k.startsWith('STATIC-CONTROL MAT:'))!;
    assert.match(mat, /connected to ground by its cord/);
    const q2 = check(LESSON_01, 'e01_q2');
    const right = choice(q2, q2.correctId);
    assert.match(right.text, /grounded mat and a wrist strap/);
    assert.match(right.why, /connected to ground by its cord/);
    assert.match(right.why, /wrist strap drains the charge from your body/);
    // the drawing carries what the words claim: the mat's ground snap and its cord
    assert.ok(B.MAT_AREA.snap && /^M/.test(B.MAT_AREA.cord));
  });

  it('EX-A-002: the solder-bench why speaks of the flux inside the solder, not "every kind of solder"', () => {
    const why = choice(card(LESSON_01, 'e01_card_solder_bench'), 'a_no_fumes').why;
    assert.match(why, /the flux inside the solder makes smoke when it is heated, and lead-free solder has flux too/);
    assert.ok(!learnerStrings(LESSON_01).some((t) => /every kind of solder/.test(t)));
  });

  it('CG-1-002: the screen guide puts the KEY under the drawing, where the page draws it', () => {
    assert.match(GUIDE_01.screen.seeing[0], /The KEY under it names each item/);
    assert.doesNotMatch(GUIDE_01.screen.seeing.join(' '), /KEY beside/);
  });

  it('CG-1-003: the guide leads to all nine cards (the ninth is the owner’s C7 card, 2026-12-22), in card order, each a card step with Show me off; the last stays the tube amplifier', () => {
    const cards = cardsOf(LESSON_01);
    assert.equal(cards.length, 9);
    assert.deepEqual(
      LESSON_01.walkthrough.map((s: AnyRec) => s.target.control),
      cards.map((c) => c.id),
      'one step per card, in the order the cards stand on the page',
    );
    for (const s of LESSON_01.walkthrough) {
      const c = card(LESSON_01, s.target.control);
      assert.equal(s.target.value, c.correctId, `${s.id}: the card's right answer`);
      assert.equal(s.showMe, false, `${s.id}: Show me never picks an answer`);
      assert.ok(s.do.includes(`“${c.title}”`), `${s.id}: the DO names its card`);
    }
    assert.equal(LESSON_01.walkthrough.at(-1).id, 'pick_tube_amp');
    const walk = finishGuide(buildEwWalk(LESSON_01, GUIDE_01.map), GUIDE_01.finish);
    for (const id of ['pick_signal', 'pick_solder']) {
      const s = walk.steps.find((x: AnyRec) => x.id === `ew.01.${id}`);
      assert.ok(s && s.doneLine && s.tapTargets?.length === 1, `${id}: a done line and its card as the tap target`);
    }
  });

  it('CG-1-004: copper traces, flux and the safety data sheet are explained where KEY IDEAS first use them', () => {
    assert.match(LESSON_01.points[1], /copper traces \(the thin copper paths on a circuit board\)/);
    assert.match(LESSON_01.points[2], /flux \(a cleaning chemical inside the solder wire that helps the solder flow\)/);
    assert.match(LESSON_01.points[2], /safety data sheet \(a sheet from its maker\) lists its hazards\./);
  });

  it('CG-1-005: the cards explain breadboard, short circuit and resistor, and print no unexplained kΩ', () => {
    const power = card(LESSON_01, 'e01_card_power_source').details.join(' ');
    assert.match(power, /breadboard \(a plastic board with rows of holes that join parts without solder\)/);
    assert.match(power, /short circuit \(an unwanted path that lets far too much current flow\)/);
    assert.match(card(LESSON_01, 'e01_card_part_swap').details.join(' '), /one resistor \(a part that limits the current\)/);
    assert.ok(!cardsOf(LESSON_01).some((c) => c.details.join(' ').includes('kΩ')));
  });

  it('CG-1-006: preamp and hum are explained in the quick checks', () => {
    assert.match(check(LESSON_01, 'e01_q1').prompt, /preamp \(a small amplifier that raises a weak signal, such as a microphone’s\)/);
    assert.match(choice(check(LESSON_01, 'e01_q3'), 'a_lift_hum').text, /hum \(a low, steady sound that comes from wall power\)/);
  });

  it('CG-1-007: the three drawings point is tied to the lesson that shows a schematic', () => {
    assert.match(LESSON_01.points[1], /In Lesson 2, VIEW switches the drawing between a schematic and the board it describes\./);
  });
});

describe('Lesson 18', () => {
  it('EX-E-008 / CG-4-018: pin 2 is signal +, pin 3 is signal −, each wire on the same pin at both ends', () => {
    const p5 = LESSON_18.points[4];
    assert.match(p5, /pin 1 is the shield/);
    assert.match(p5, /pin 2 is signal \+ and pin 3 is signal −/);
    assert.match(p5, /Each wire goes to the same pin number at both ends of the cable\./);
    // the swapped-pins answer now stands on the point
    assert.match(choice(card(LESSON_18, 'e18_card_test'), 'c_swap').why, /puts signal \+ on pin 3 and signal − on pin 2 at that end only/);
    const right = choice(card(LESSON_18, 'e18_card_connectors'), 'b_right');
    assert.match(right.text, /signal \+ to pin 2, signal − to pin 3/);
  });

  it('EX-E-009: "any order" is wrong because the braid must be on pin 1, not because of a pin plan', () => {
    const why = choice(card(LESSON_18, 'e18_card_connectors'), 'c_any').why;
    assert.doesNotMatch(why, /works with every other cable and connector/);
    assert.match(why, /^The TS plug half is right\. On the XLR, matching ends only make the cable pass a pin-to-pin test\. The cable’s shield goes on pin 1, where audio equipment connects the shield to ground, so the shield carries outside noise away\. Signal \+ goes on pin 2 and signal − on pin 3\.$/);
  });

  it('EX-E-010: the ball card names the cold joint', () => {
    assert.match(choice(card(LESSON_18, 'e18_card_ball'), 'a_rework').why, /Technicians often call a joint like this a cold joint\./);
  });

  it('ROUND 2: the guide leads to all eight cards, in page order, each a card step with Show me off; the last step is the last card', async () => {
    const { GUIDE_18 } = await import(`${E}pages/guides/guide18.ts`);
    const S = await import(`${E}art/solder/geometry.ts`);
    const cards = cardsOf(LESSON_18);
    assert.equal(cards.length, 8);
    assert.deepEqual(LESSON_18.walkthrough.map((s: AnyRec) => s.target.control), cards.map((c) => c.id), 'one step per card, in page order');
    assert.equal(LESSON_18.walkthrough.at(-1).target.control, cards.at(-1)!.id);
    const walk = finishGuide(buildEwWalk(LESSON_18, GUIDE_18.map), GUIDE_18.finish);
    for (const s of LESSON_18.walkthrough) {
      const c = card(LESSON_18, s.target.control);
      assert.equal(s.target.value, c.correctId, `${s.id}: the card's right answer`);
      assert.equal(s.showMe, false, `${s.id}: Show me never picks an answer`);
      assert.ok(s.do.includes(`“${c.title}”`), `${s.id}: the DO names its card`);
      const w = walk.steps.find((x: AnyRec) => x.id === `ew.18.${s.id}`);
      assert.deepEqual(w.tapTargets, [`ew.18.${c.id}`], `${s.id}: its own card is the tap target`);
      assert.ok(w.doneLine, `${s.id}: a done line`);
    }
    // each new NOTICE names what its card's drawing shows
    const drawn: Record<string, string[]> = {
      find_little: ['SOLDER', 'PAD', 'LEAD'],
      find_ball: ['SOLDER', 'PAD', 'LEAD'],
      find_lifted: ['PAD', 'TRACK'],
      test_cable: ['REAR', 'STRAND', 'METER'],
    };
    for (const [id, words] of Object.entries(drawn)) {
      const s = LESSON_18.walkthrough.find((x: AnyRec) => x.id === id)!;
      const on = S.CARD_SPECS[s.target.control].labels.flatMap((l: AnyRec) => l.text.split(': '));
      for (const w of words) {
        assert.ok(on.includes(w), `${id}: ${w} is drawn`);
        assert.ok(s.notice.toLowerCase().includes(w.toLowerCase()), `${id}: the NOTICE names ${w}`);
      }
    }
  });

  it('E22: no temperature, no seconds, no hold time anywhere in Lesson 18', () => {
    for (const t of learnerStrings(LESSON_18)) assert.doesNotMatch(t, /°|\bdegrees?\b|\bseconds\b|\ba second\b|\bhold (it )?for\b|\b\d+\s?(s|sec|secs|°?C|°?F)\b/i, t);
  });
});

describe('CG-1-035 / CG-4-011: the right answer is not found by its length', () => {
  for (const L of [LESSON_01, LESSON_18]) {
    it(`Lesson ${L.num}: right answer longest in at most a third of the cards and checks, shortest in at most a third, never far longer`, () => {
      const items: AnyRec[] = [...cardsOf(L), ...L.checks];
      let longest = 0;
      let shortest = 0;
      for (const it of items) {
        const right = choice(it, it.correctId).text.length;
        const wrong = it.choices.filter((c: AnyRec) => c.id !== it.correctId).map((c: AnyRec) => c.text.length);
        if (right > Math.max(...wrong)) longest++;
        if (right < Math.min(...wrong)) shortest++;
        assert.ok(right <= Math.max(...wrong) * 1.15, `${it.id}: the right answer (${right}) stands out against ${wrong.join(', ')}`);
      }
      const cap = Math.ceil(items.length / 3);
      assert.ok(longest <= cap, `right answer longest in ${longest} of ${items.length}`);
      assert.ok(shortest <= cap, `right answer shortest in ${shortest} of ${items.length}`);
    });
  }
});

describe('ROUND 3 (second review)', () => {
  it('CG2-A-11: the mat and the wrist strap are two sentences, so the mat does not read as working only with a strap on', () => {
    assert.doesNotMatch(LESSON_01.points[3], /ground, while you wear/);
  });
  it('CG2-A-10: the pocket choice carries no padding about cleanliness', () => {
    assert.equal(choice(check(LESSON_01, 'e01_q2'), 'c_pocket').text, 'Your shirt pocket until it is needed, then the bare bench top while you work.');
  });
  it('CG2-A-29: the skill choice of Lesson 18 quick check 3 does not repeat the prompt', () => {
    assert.equal(choice(check(LESSON_18, 'e18_q3'), 'a_skill').text, 'The skill to make good joints with a real iron.');
  });
  it('EX2-A-006: hum is glossed with wall power, and not with the word "buzz"', () => {
    assert.doesNotMatch(choice(check(LESSON_01, 'e01_q3'), 'a_lift_hum').text, /buzz|from the power\)/);
  });
  it('CG2-A-01: each Lesson 18 step points at its own card only (never at the reference drawing at the top) and its DO says where the card drawing is', () => {
    for (const s of LESSON_18.walkthrough) {
      // Its own card WITH the drawing just above it (`_block`, lead after WK5-18): still never the reference drawing at the top.
      assert.equal(s.anchor, `ew.18.${s.target.control}_block`, `${s.id}: anchors its card and that card's own drawing only`);
      assert.match(s.do, /, look at the drawing just above the card, then scroll down to its answers and pick /, `${s.id}: the DO says which drawing`);
    }
  });
});

describe('round 5 (third on-screen walk)', () => {
  it('WK3-D-1-01: every Lesson 1 card ends its details with the question it asks', () => {
    for (const c of cardsOf(LESSON_01)) assert.match(c.details.at(-1), /\?$/, `${c.id}: no question line`);
    assert.equal(card(LESSON_01, 'e01_card_part_swap').details.at(-1), 'What do you do to change the resistor?');
    assert.equal(card(LESSON_01, 'e01_card_solder_bench').details.at(-1), 'What do you do before you start soldering?');
    assert.equal(card(LESSON_01, 'e01_card_stored_charge').details.at(-1), 'What do you do with the board?');
    assert.equal(card(LESSON_01, 'e01_card_exposed_supply').details.at(-1), 'What do you do with the speaker?');
    assert.equal(card(LESSON_01, 'e01_card_tube_amp').details.at(-1), 'What do you do with the amplifier?');
  });
  it('WK3-D-18-01: the "any order" reason says shield, in one plain statement, with no "braid" and no inverted clause', () => {
    const why = choice(card(LESSON_18, 'e18_card_connectors'), 'c_any').why;
    assert.match(why, /The cable’s shield goes on pin 1, where audio equipment connects the shield to ground, so the shield carries outside noise away\./);
    assert.doesNotMatch(why, /braid|only there does/);
  });
});
