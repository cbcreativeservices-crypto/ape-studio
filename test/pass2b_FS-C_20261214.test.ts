/**
 * Pro Audio Safety Lab — pins for audit pass 2 again (Fable, 2026-12-14),
 * fixer FS-C: Safety Lessons 11 to 14 (data/lesson11.ts … lesson14.ts) and the
 * key swatches of their three drawings. Findings: PASS2B_S2-C, PASS2B_X2.
 *
 *   S2-C-001 = X2-001  Lesson 12, “4:10 p.m. Thunder again”: the card and the
 *                      guide step say what the THUNDER CLOCK shows (20 MIN
 *                      until the card is answered correctly, then BACK TO 0);
 *   S2-C-002           Lesson 11: the drive home is a drive home, not a drive
 *                      to “the next venue”;
 *   S2-C-003           Lesson 12, 3:40 p.m.: no “clear sky” under a sky drawn
 *                      dark; the rain comes with the 3:50 p.m. card;
 *   S2-C-004 · -005    Lesson 11: the timeline has PLACES for breaks until the
 *                      shift cards are answered correctly;
 *   S2-C-006           Lesson 11, steps 3 and 4: NOTICE speaks of the card;
 *   S2-C-007           Lesson 12: the day ends in the late afternoon, and LATER
 *                      moves to the next step (the THUNDER CLOCK is the clock);
 *   S2-C-008           a key swatch shows a word the drawing prints, and the
 *                      word fits the 44-wide swatch;
 *   S2-C-009           Lesson 13: the replies card says to open a request first;
 *   S2-C-010           Lesson 14: the smoke answer raises the alarm on the way
 *                      out (the one pull station is across the building);
 *   X2-011             b_conversation/scene.tsx: the unused INK import is gone;
 *   X2-005             no straight quote mark is left on a learner line of
 *                      Lessons 11 to 14.
 *
 * Held for the owner and NOT changed here: S2-C-011 (B9), S2-C-012 and X2-014 (W1).
 * wording updated 2026-12-24, text audit
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { oswaldWidth } from '../src/screens/lab/grounding/art/sharedB/textWidth.ts';
import { SAFETY_LESSON_11 } from '../src/screens/lab/safety/data/lesson11.ts';
import { SAFETY_LESSON_12 } from '../src/screens/lab/safety/data/lesson12.ts';
import { SAFETY_LESSON_13 } from '../src/screens/lab/safety/data/lesson13.ts';
import { SAFETY_LESSON_14 } from '../src/screens/lab/safety/data/lesson14.ts';

const SP = 'src/screens/lab/safety/';
const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const L = (n: number) => read(`${SP}data/lesson${n}.ts`);

type Choice = { id: string; text: string; why: string };
type Card = { id: string; title: string; details: string[]; choices: Choice[]; correctId: string };
type Lesson = {
  num: number;
  figure: { caption: string; key: string[] };
  interaction: { intro: string; cards: Card[] };
  tour: { id: string; anchor: string | string[]; says: string }[];
  walkthrough: { id: string; anchor: string | string[]; do: string; notice: string; why: string }[];
};
const LESSONS = [SAFETY_LESSON_11, SAFETY_LESSON_12, SAFETY_LESSON_13, SAFETY_LESSON_14] as unknown as Lesson[];
const lesson = (n: number) => LESSONS.find((l) => l.num === n)!;
const card = (n: number, id: string) => lesson(n).interaction.cards.find((c) => c.id === id)!;
const tour = (n: number, id: string) => lesson(n).tour.find((t) => t.id === id)!;
const step = (n: number, id: string) => lesson(n).walkthrough.find((s) => s.id === id)!;

/** [finding, lesson number, the new words (present), the old words (gone)] */
const LINES: readonly [string, number, string, string][] = [
  ['S2-C-001', 12, "notice: 'The THUNDER CLOCK reads 20 MIN until this card is answered correctly. Then it reads BACK TO 0.',", 'With the new thunder, the thunder clock goes back to 0.'],
  ['S2-C-001', 12, "'Everyone is sheltered. It has been twenty minutes since the last thunder.',", 'Twenty minutes had passed since the last thunder'],
  ['S2-C-002', 11, "'Home is a three-hour drive away, and the team wants to leave now.',", 'The next venue is three hours away'],
  ['S2-C-002', 11, 'and home is a three-hour drive away.', 'and the next venue is three hours away.'],
  ['S2-C-003', 12, "'Thunder rumbles in the distance. No rain is falling yet.',", 'The sky overhead still looks clear'],
  // T6 (owner answers 2026-12-15, pinned in test/answers1215_SA_20261215.test.ts): one sentence about people follows these words
  ['S2-C-004', 11, "a shift timeline from load-in to the drive home, with places for breaks, role swaps and the transport plan. A setup that fits the person,", 'the transport plan marked'],
  ['S2-C-005', 11, "They fill in as you answer the shift cards correctly.',", 'as you answer the shift cards.'],
  ['S2-C-006', 11, "notice: 'On this card, the schedule has no planned breaks, and the same two people do all the heavy handling.',", "notice: 'The schedule has no planned breaks"],
  ['S2-C-006', 11, "notice: 'On this card, the driver has been awake for twenty hours, and home is a three-hour drive away.',", "notice: 'The driver has been awake"],
  ['S2-C-007', 12, 'above a timeline from setup to late afternoon. A weather panel', 'from setup to evening'],
  ['S2-C-007', 12, 'Tap LATER to move to the next step of the day; nothing here is timed.', 'Tap LATER to move the clock forward;'],
  ['S2-C-007', 12, "says: 'One fictional festival day, from setup to late afternoon. Tap LATER to move to the next step. Nothing is timed.',", 'Tap LATER to move the clock forward.'],
  ['S2-C-009', 13, "says: 'Open a request, then pick the reply you would give. Other wording that does the same thing is just as good.',", "says: 'Pick the reply you would give."],
  ['S2-C-010', 14, "text: 'Close the door, raise the alarm, alert others, evacuate by the planned route, and do not go back in',", 'raise the alarm at the pull station'],
  // X2-005: the four lines written on 2026-12-14 with a straight apostrophe
  ['X2-005', 12, 'this plan’s 30 minutes start again from the latest thunder', "plan\\'s"],
  ['X2-005', 12, 'and only with the decision-maker’s all-clear', "decision-maker\\'s"],
  ['X2-005', 14, 'and it can conflict with the venue’s plan.', "venue\\'s"],
  ['X2-005', 13, "do: 'Open “Manager: ‘Just move that console yourself’”.',", '"Just move that console yourself"'],
  ['X2-005', 13, "do: 'Open “Coworker: ‘Ready to power the amps?’”.',", '"Ready to power the amps?"'],
  ['X2-005', 13, "text: '“Let’s put a sign on the cases saying ‘exit behind’, so people know where the exit is if they need it.”',", "\\'exit behind\\'"],
  ['X2-005', 11, "title: 'Shift: “just one more hour”',", '"just one more hour"'],
];

describe('pass 2 again · FS-C · Safety Lessons 11–14: the words', () => {
  for (const [id, n, now, gone] of LINES) {
    it(`${id} · Lesson ${n}: “${now.slice(0, 56)}…”`, () => {
      const src = L(n);
      assert.ok(src.includes(now), `missing: ${now}`);
      assert.ok(!src.includes(gone), `still there: ${gone}`);
    });
  }
});

describe('pass 2 again · FS-C · the words against the screen', () => {
  it('S2-C-001: the step’s NOTICE uses the two readings the drawing’s clock gives at that card, and the screen guide says the same', () => {
    const G = read(`${SP}art/b_festival/geometry.ts`);
    // before the right answer the clock reads 20 MIN; after it, BACK TO 0
    assert.match(G, /case THUNDER_AGAIN_CARD:\n\s*return thunderAgainRight \? \{ windOver: true, clock: 'BACK TO 0', minutes: 0 \} : \{ windOver: true, clock: '20 MIN', minutes: 20 \};/);
    assert.match(G, /export const THUNDER_AGAIN_CARD = 's12_card_thunder_again';/);
    const s = step(12, 'open_thunder_again');
    assert.equal(s.notice, 'The THUNDER CLOCK reads 20 MIN until this card is answered correctly. Then it reads BACK TO 0.');
    assert.deepEqual([s.anchor].flat(), ['sa.12.timeline', 'sa.12.thunder_clock']);
    // the WHY still carries the rule
    assert.equal(s.why, 'Each new thunder restarts the 30-minute wait.');
    assert.ok(read(`${SP}safetyScreenGuidesB.ts`).includes('the THUNDER CLOCK reads 20 MIN. Answer the card correctly and watch it go BACK TO 0.'));
    // the card is in the present tense, like the lines around it
    assert.deepEqual(card(12, 's12_card_thunder_again').details, ['Everyone is sheltered. It has been twenty minutes since the last thunder.', 'Then there is another rumble.']);
  });

  it('S2-C-002: the drive-home card, its step and the drawing name one trip (home)', () => {
    const c = card(11, 's11_card_driver');
    assert.equal(c.title, 'Shift: the drive home');
    assert.equal(c.details[1], 'Home is a three-hour drive away, and the team wants to leave now.');
    assert.doesNotMatch(L(11), /next venue/i);
    assert.match(step(11, 'open_driver').why, /^The job is not over until everyone is home\./);
    assert.ok(read(`${SP}art/b_ergo/geometry.ts`).includes('DRIVE HOME'));
  });

  it('S2-C-003: at 3:40 p.m. no rain is falling; the rain comes with the next card (3:50 p.m.)', () => {
    const cards = lesson(12).interaction.cards;
    const i = cards.findIndex((c) => c.id === 's12_card_thunder');
    assert.equal(cards[i].details[0], 'Thunder rumbles in the distance. No rain is falling yet.');
    assert.equal(cards[i + 1].id, 's12_card_rain_power');
    assert.match(cards[i + 1].title, /^3:50 p\.m\. Rain /);
    // no card before 3:50 says it rains, and none says the sky is clear while the drawing's sky is dark (wind over the threshold)
    for (const c of cards.slice(0, i + 1)) assert.doesNotMatch(c.details.join(' '), /(?<!No )\brain is (falling|pooling)|sky\b[^.]*\bclear\b/, c.id);
  });

  it('S2-C-004 · -005: before the shift cards are answered correctly the timeline has places, not marks', () => {
    assert.match(lesson(11).figure.caption, /with places for breaks, role swaps and the transport plan\. A setup that fits the person, and a shift with planned breaks, mean less strain and fewer tired mistakes\.$/);
    assert.match(tour(11, 't_timeline').says, / They fill in as you answer the shift cards correctly\.$/);
    // the slots and the driver line change only on the right answer
    const P = read(`${SP}pages/BLessonPages.tsx`);
    assert.match(P, /shiftFixed=\{right\(answers, 's11_card_shift'\)\}\n\s*driverFixed=\{right\(answers, 's11_card_driver'\)\}/);
  });

  it('S2-C-006: steps 3 and 4 of Lesson 11 say “On this card” (the lit timeline may already show the fixed schedule)', () => {
    assert.match(step(11, 'open_shift').notice, /^On this card, the schedule has no planned breaks,/);
    assert.match(step(11, 'open_driver').notice, /^On this card, the driver has been awake for twenty hours,/);
  });

  it('S2-C-007: the day’s last step is in the afternoon, and only the THUNDER CLOCK is called a clock', () => {
    const cards = lesson(12).interaction.cards;
    assert.match(cards[cards.length - 1].title, /^4:45 p\.m\. /);
    for (const line of [lesson(12).figure.caption, lesson(12).interaction.intro, tour(12, 't_timeline').says]) {
      assert.doesNotMatch(line, /\bevening\b/);
      assert.doesNotMatch(line, /move the clock/);
    }
    assert.match(lesson(12).interaction.intro, /^One fictional festival day, in order\. Tap LATER to move to the next step of the day; nothing here is timed\./);
  });

  it('S2-C-009: Lesson 13’s replies card lights the replies and says how they appear', () => {
    const t = tour(13, 't_replies');
    assert.equal(t.anchor, 'sa.13.replies');
    assert.match(t.says, /^Open a request, then pick the reply you would give\. /);
  });

  it('S2-C-010: the smoke answer names no alarm place; the venue card still teaches where the pull station is', () => {
    const smoke = lesson(14).interaction.cards.find((c) => c.choices.some((ch) => ch.text.startsWith('Close the door, raise the alarm,')))!;
    const right = smoke.choices.find((ch) => ch.id === smoke.correctId)!;
    assert.equal(right.text, 'Close the door, raise the alarm, alert others, evacuate by the planned route, and do not go back in');
    for (const ch of smoke.choices) assert.doesNotMatch(ch.text, /pull station/, ch.id);
    assert.ok(L(14).includes('The fire alarm pull station is by the house-left exit (E2)'));
    assert.ok(lesson(14).figure.key.includes('Alarm point (fire alarm pull station by E2)'));
  });
});

describe('pass 2 again · FS-C · key swatches show a word the drawing prints', () => {
  const FEST = read(`${SP}art/b_festival/geometry.ts`);
  const ERGO = read(`${SP}art/b_ergo/geometry.ts`);
  const TALK = read(`${SP}art/b_conversation/geometry.ts`);
  const swatchesOf = (src: string) => /export const KEY_SWATCHES: readonly KeySwatch\[\] = \[\n([\s\S]*?)\n\];/.exec(src)![1];

  it('S2-C-008: Lesson 12’s weather-panel swatch reads WEATHER, the panel’s own title word', () => {
    assert.ok(swatchesOf(FEST).includes("{ kind: 'box', fill: INK.panel, stroke: INK.panelEdge, text: 'WEATHER', textColor: INK.text },"));
    assert.doesNotMatch(swatchesOf(FEST), /'WX'/);
    assert.ok(FEST.includes("text: 'WEATHER (FICTIONAL)'"));
    assert.equal(lesson(12).figure.key[1], 'Weather panel (fictional)');
  });

  it('S2-C-008: Lesson 11’s display swatch reads DISPLAY, the drawn label', () => {
    assert.ok(swatchesOf(ERGO).includes("{ kind: 'chip', text: 'DISPLAY', color: SCREEN_BLUE },"));
    assert.doesNotMatch(swatchesOf(ERGO), /'SCREEN'/);
    assert.match(ERGO, /\{ x: \d+, y: \d+, text: 'DISPLAY', fs: 9, color: SCREEN_BLUE,/);
    assert.match(lesson(11).figure.key[1], /^Display /);
  });

  it('S2-C-008: Lesson 13’s request swatch reads REQUEST, the speech box’s own label', () => {
    assert.ok(swatchesOf(TALK).includes("{ kind: 'box', fill: '#0e1622', stroke: REQUEST_BLUE, text: 'REQUEST', textColor: REQUEST_BLUE },"));
    assert.doesNotMatch(swatchesOf(TALK), /'ASK'/);
    assert.match(TALK, /text: 'REQUEST', fs: 9, color: REQUEST_BLUE, align: 'left'/);
    assert.match(lesson(13).figure.key[0], /^Request /);
  });

  it('S2-C-008: each new word fits the key’s 44-wide swatch box at the size it is printed', () => {
    // the swatch styles (grounding/pages/DecisionCards.tsx): the numbers the widths below are worked from
    const D = read('src/screens/lab/grounding/pages/DecisionCards.tsx');
    assert.ok(D.includes("swatchBox: { width: 44, height: 20, alignItems: 'center', justifyContent: 'center' },"));
    assert.ok(D.includes("swBox: { minWidth: 36, height: 18, borderRadius: 3, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },"));
    assert.ok(D.includes('swBoxText: { fontFamily: fonts.oswaldMedium, fontSize: 9, lineHeight: 12, letterSpacing: 0.3 },'));
    assert.ok(D.includes("swChip: { height: 18, borderRadius: 4, borderWidth: 1.2, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 3 },"));
    assert.ok(D.includes('swChipText: { fontFamily: fonts.oswaldSemiBold, fontSize: 9, lineHeight: 12, letterSpacing: 0.3 },'));
    const box = (t: string) => oswaldWidth(t, 9, 0.3, 'medium') + 2 * 2 + 2 * 1.2;
    const chip = (t: string) => oswaldWidth(t, 9, 0.3, 'semiBold') + 2 * 3 + 2 * 1.2;
    // WEATHER 41.5, REQUEST 39.7, DISPLAY 40.9 (no kerning counted, so the real word is never wider)
    assert.ok(box('WEATHER') <= 44 && box('WEATHER') > 41, `WEATHER ${box('WEATHER')}`);
    assert.ok(box('REQUEST') <= 44 && box('REQUEST') > 39, `REQUEST ${box('REQUEST')}`);
    assert.ok(chip('DISPLAY') <= 44 && chip('DISPLAY') > 40, `DISPLAY ${chip('DISPLAY')}`);
  });
});

describe('pass 2 again · FS-C · small code and quote marks', () => {
  it('X2-011: b_conversation/scene.tsx no longer imports INK (it used it nowhere)', () => {
    const S = read(`${SP}art/b_conversation/scene.tsx`);
    assert.doesNotMatch(S, /\bINK\b/);
    assert.doesNotMatch(S, /figureKey\/types/);
  });

  it('X2-005: no learner line of Lessons 11–14 holds a straight quote mark, and curly quotes pair up', () => {
    const NON_TEXT = new Set(['id', 'anchor', 'correctId', 'unit', 'target', 'glossary', 'kind', 'control', 'value']);
    const strings = (v: unknown, out: string[] = []): string[] => {
      if (typeof v === 'string') out.push(v);
      else if (Array.isArray(v)) for (const x of v) strings(x, out);
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (!NON_TEXT.has(k)) strings(x, out);
      return out;
    };
    for (const l of LESSONS) {
      const all = strings(l);
      assert.ok(all.length > 60, `Lesson ${l.num}: ${all.length} strings read`);
      for (const s of all) {
        assert.doesNotMatch(s, /['"]/, `Lesson ${l.num}: ${s}`);
        assert.equal((s.match(/“/g) ?? []).length, (s.match(/”/g) ?? []).length, `Lesson ${l.num}: ${s}`);
      }
    }
  });

  it('X2-005: a step that opens a Lesson 13 card quotes its title whole, the request inside it in single marks (never two closing quotes in a row)', () => {
    const titles = lesson(13).interaction.cards.map((c) => c.title);
    assert.ok(titles.includes('Manager: “Just move that console yourself”') && titles.includes('Coworker: “Ready to power the amps?”'));
    for (const l of LESSONS) {
      const own = l.interaction.cards.map((c) => c.title);
      for (const s of l.walkthrough.filter((x) => /^Open /.test(x.do))) assert.ok(own.some((t) => s.do === `Open “${t.replace(/“/g, '‘').replace(/”/g, '’')}”.`), `Lesson ${l.num} ${s.id}: ${s.do}`);
    }
    // the screen guide quotes the same title the same way
    assert.ok(read(`${SP}safetyScreenGuidesB.ts`).includes('Open “Coworker: ‘Ready to power the amps?’” and follow the CLOSED LOOP'));
  });
});
