/**
 * Owner 2026-12-08, "Fix findings 2, 4 and 5" (Compression guide run with sound on):
 *  4. Steps 1 and 5 pointed at the wrong control: the card asked for THRESH (or RATIO) first, while the
 *     hint under it said "Tap RATIO (THRESH) to put it on the slider". The hint now follows the order the
 *     card asks things — a restore line, then "First, …", then the step's own controls in pulse order —
 *     and says nothing while the slider already holds the first one still needed.
 *  5. MAKEUP +6 dB left from an earlier run made the Tour's "shown smaller on OUT" untrue: THE DISPLAY,
 *     ORIGINAL PEAK and RATIO cards now carry a MAKEUP 0 dB restore line (the owner's words untouched).
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});

const { COMPRESSION_WALK } = await import('../src/screens/lab/walks/compressionWalk.ts');
const TT = await import('../src/features/lab/walkthrough/tapTargets.ts');
const RQ = await import('../src/features/lab/walkthrough/requires.ts');

const walk = COMPRESSION_WALK!;
type View = Parameters<typeof TT.laneHintFor>[1];
const START = { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false, tempo: 120 } as Record<string, number | string | boolean>;
const doView = (id: string) => {
  const at = walk.steps.findIndex((s) => s.id === id);
  return { kind: 'do', at, step: walk.steps[at], n: at + 1 } as unknown as View;
};
const tourView = (id: string) => {
  const at = walk.tour.findIndex((c) => c.id === id);
  return { kind: 'tour', at, card: walk.tour[at], first: false } as unknown as Parameters<typeof RQ.viewRestore>[0];
};

describe('finding 4: the slider hint names what the card asks for first', () => {
  it('step 5 after step 4 (THRESH −20 on the slider): no "Tap RATIO" while THRESH must come back to −30 first', () => {
    const s = { ...START, source: 'sine', thresh: -20 };
    assert.equal(TT.laneHintFor(walk, doView('compression.ratio'), 'thresh', s), null);
    // The slider holds another control: the hint names THRESH, the first thing the step asks.
    assert.equal(TT.laneHintFor(walk, doView('compression.ratio'), 'makeup', s), 'thresh');
    // THRESH done at −30: now RATIO is the one to put on the slider.
    assert.equal(TT.laneHintFor(walk, doView('compression.ratio'), 'thresh', { ...s, thresh: -30 }), 'ratio');
  });
  it('step 1 with RATIO left off 4:1: the restore line asks for RATIO first, so the hint names RATIO, not THRESH', () => {
    const s = { ...START, ratio: 8, thresh: -30 };
    assert.equal(TT.laneHintFor(walk, doView('compression.play'), 'thresh', s), 'ratio');
    assert.equal(TT.laneHintFor(walk, doView('compression.play'), 'ratio', s), null);
    // Everything at the opening values: no hint at all.
    assert.equal(TT.laneHintFor(walk, doView('compression.play'), 'thresh', START), null);
  });
  it('Tour cards keep their rule: a card about a slider names it while the slider holds another', () => {
    const v = { kind: 'tour', at: 0, card: walk.tour.find((c) => c.id === 'ratio')!, first: false } as unknown as View;
    assert.equal(TT.laneHintFor(walk, v, 'thresh', START), 'ratio');
    assert.equal(TT.laneHintFor(walk, v, 'ratio', START), null);
  });
});

describe('finding 5: MAKEUP left at +6 dB never makes a Tour card untrue', () => {
  const LINE = 'These words are about MAKEUP at 0 dB (decibels), adding nothing. Tap MAKEUP and drag its slider back to 0 dB.';
  for (const id of ['display', 'peak', 'ratio']) {
    it(`${id}: MAKEUP +6 dB shows the restore line; MAKEUP 0 dB shows none`, () => {
      assert.deepEqual(RQ.viewRestore(tourView(id), { ...START, makeup: 6 })?.lines, [LINE]);
      assert.equal(RQ.viewRestore(tourView(id), START), null);
    });
  }
  it('the MAKEUP card itself, and cards not about OUT, ask nothing of MAKEUP', () => {
    for (const id of ['event', 'gr', 'thresh', 'knee', 'makeup', 'readouts']) assert.equal(RQ.viewRestore(tourView(id), { ...START, makeup: 6 }), null, id);
  });
});
