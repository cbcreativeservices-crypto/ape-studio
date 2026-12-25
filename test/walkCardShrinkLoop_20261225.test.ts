import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as LY from '../src/features/lab/walkthrough/layout.ts';

// Pixel, 2026-12-25, Electronics Lesson 17 step 4 with the BLOCK chooser open: "Maximum update depth exceeded" in
// WalkthroughHost. The card shrunk to its DO line reported its small height as the card's height, so placement
// kept switching between the whole card and the DO line (layout.ts noteFullCard).
const W = 411;
const H = 900;
/** One free band of `room` between two blocks nothing may cover. */
const place = (room: number, cardH: number, minH: number) =>
  LY.placeCard({
    W, H, topLimit: 0, bottomLimit: H,
    hard: [{ x: 0, y: 0, w: W, h: 300 }, { x: 0, y: 300 + room + 2 * LY.CARD_GAP, w: W, h: H }],
    soft: [], cardH, minH, compactH: 118, compactOk: true,
  });

/** The host's render → measure → place cycle; returns the card form of each round. `first` = a stale first measure. */
function run(room: number, whole: number, hold: boolean, first = whole, small = 118) {
  let full = LY.NO_FULL_CARD, cardH = 0, fixedH = 0, seen = 0;
  const forms: string[] = [];
  for (let i = 0; i < 40; i++) {
    const p = hold ? LY.placeHeights(full, 'k', cardH, fixedH) : { cardH, fixedH };
    const compact = place(room, p.cardH, p.fixedH).compact === true;
    forms.push(compact ? 'small' : 'whole');
    const h = compact ? small : seen++ === 0 ? first : whole;
    cardH = LY.settleHeight(cardH, h);
    fixedH = LY.settleHeight(fixedH, h);
    full = LY.noteFullCard(full, 'k', h, h, compact);
  }
  return forms;
}
const flips = (f: string[]) => f.filter((x, i) => i > 0 && x !== f[i - 1]).length;

test('the loop: without the memory a long DO flips for ever in a 170 pt band', () => {
  assert.equal(flips(run(170, 200, false)), 39);
});
test('the whole card gets one more try, then the DO line stays', () => {
  for (const [room, whole] of [[160, 162], [170, 200], [190, 260], [240, 400]]) {
    const f = run(room, whole, true);
    assert.ok(flips(f) <= 3, `${room}/${whole}: ${flips(f)} flips`);
    assert.equal(f.at(-1), 'small');
  }
});
test('a stale first measure does not keep a card small that fits', () => {
  assert.equal(run(170, 165, true, 230).at(-1), 'whole');
});
test('cards that never looped are placed as before', () => {
  for (const [room, whole] of [[150, 200], [130, 170], [300, 200], [200, 200]]) assert.deepEqual(run(room, whole, true), run(room, whole, false));
});
test('new words, or more room, bring the whole card back', () => {
  let c = LY.NO_FULL_CARD;
  for (const small of [false, true, false, true]) c = LY.noteFullCard(c, 'a', small ? 118 : 200, small ? 118 : 200, small);
  assert.deepEqual(LY.placeHeights(c, 'a', 118, 118), { cardH: 200, fixedH: 200 });
  assert.deepEqual(LY.placeHeights(c, 'b', 118, 118), { cardH: 118, fixedH: 118 });
  assert.equal(place(210, 200, 200).compact, undefined);
  assert.equal(LY.noteFullCard(c, 'a', 118, 118, true), c, 'no new state for the same card');
});
test('the host places by the remembered size and tells the memory which form it measured', () => {
  const s = readFileSync('src/features/lab/walkthrough/WalkthroughHost.tsx', 'utf8').replace(/\r\n/g, '\n');
  assert.match(s, /cardH: placeH\.cardH,/);
  assert.match(s, /: placeH\.fixedH,/);
  assert.match(s, /onHeight\(natural, placeFloor, compact\)/);
});
