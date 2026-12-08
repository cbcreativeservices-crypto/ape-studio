/**
 * THE CARD LOOP (owner 2026-12-08, "Fix the card loop"): Compression's SPEED card, with its row of settings
 * open under it, re-rendered without end ("Maximum update depth exceeded", WalkthroughHost onLayout). Measured
 * on the Pixel: the card's fixed height flipped 172 / 173 pt with placement's room, every frame, forever
 * (pixel snapping moves the card's measured parts by a fraction when the card moves 1 pt).
 * The host now keeps a height that wobbles by 1 pt or less (layout.ts settleHeight).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const LY = await import('../src/features/lab/walkthrough/layout.ts');
const host = readFileSync(new URL('../src/features/lab/walkthrough/WalkthroughHost.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

describe('card height wobble (2026-12-08 card loop)', () => {
  it('a 1 pt wobble keeps the height in use', () => {
    assert.equal(LY.settleHeight(172, 173), 172);
    assert.equal(LY.settleHeight(173, 172), 173);
    assert.equal(LY.settleHeight(172, 172.6), 172);
  });

  it('a real change, the first height and a reset always come through', () => {
    assert.equal(LY.settleHeight(172, 178), 178);
    assert.equal(LY.settleHeight(178, 172), 172);
    assert.equal(LY.settleHeight(0, 173), 173);
    assert.equal(LY.settleHeight(173, 0), 0);
  });

  it('the measured 172 / 173 cycle settles at once', () => {
    // The Pixel log: the card reported these, one per frame, without end.
    let cardFixedH = 0;
    const seen = new Set<number>();
    for (const f of [173, 172, 173, 172, 173, 172, 173, 172]) {
      cardFixedH = LY.settleHeight(cardFixedH, f);
      seen.add(cardFixedH);
    }
    assert.deepEqual([...seen], [173]);
  });

  it('the host stores both card heights through settleHeight', () => {
    assert.match(host, /setCardH\(\(p\) => settleHeight\(p, h\)\)/);
    assert.match(host, /setCardFixedH\(\(p\) => settleHeight\(p, f\)\)/);
    assert.doesNotMatch(host, /setCardH\(h\)/);
    assert.doesNotMatch(host, /CARDDBG/);
  });
});
