/**
 * ▶ ALREADY ON, PINNED (owner 2026-12-06, on the Pixel: "tapping the play button (asked) when already playing
 * makes user hit play button 2 more times to make work again.... this is awkward").
 *
 * A step's rule is judged after every change, never on arrival (evaluate.ts). So a step that asks for ▶ while the
 * sound already plays (left on from the Tour's PLAY card) did not count: the asked tap STOPPED the sound, and only
 * a second tap, starting it again, finished the step. Now a DO reached FORWARD (a step done, NEXT) whose rule asks
 * for ▶ and already holds counts at once (flow.ts doneOnArrival; the host judges it with the beat). Never after
 * ‹ BACK: that takes the student to a step on purpose, to do it again.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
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
const F = await import('../src/features/lab/walkthrough/flow.ts');
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const walk = COMPRESSION_WALK!;
const START = { thresh: -40, ratio: 4, attack: 0.5, release: 30, makeup: 0, source: 'burst', playing: false, tempo: 120 } as Record<string, number | string | boolean>;
const items = F.walkItems(walk);
const first = items.findIndex((it: { kind: string }) => it.kind === 'step');
type V = { kind: string; n?: number };

describe('▶ already on: a step that asks for ▶ counts without stopping the sound', () => {
  it('NEXT from the last Tour card onto step 1 with the sound playing: done on arrival', () => {
    const s = { ...START, playing: true };
    const r = F.createWalkRunner(walk, s, first - 1, { deferDone: true });
    assert.equal((r.view() as V).kind, 'tour');
    assert.equal(r.doneOnArrival(), false, 'a Tour card is not a DO');
    r.next();
    assert.equal((r.view() as V).n, 1);
    assert.equal(r.doneOnArrival(), true);
    // The host then judges the same state (no change needed): the step finishes, with the beat.
    assert.equal(r.setState(s), true);
    assert.equal(r.finish(), true);
    assert.equal((r.view() as V).n, 2);
  });
  it('the sound stopped: not done on arrival (the student taps ▶, once)', () => {
    const r = F.createWalkRunner(walk, START, first - 1, { deferDone: true });
    r.next();
    assert.equal(r.doneOnArrival(), false);
    assert.equal(r.setState({ ...START, playing: true }), true, 'one tap on ▶ does step 1');
  });
  it('the rest of the rule not met (THRESH moved): not done on arrival; the card asks for it first', () => {
    const r = F.createWalkRunner(walk, { ...START, thresh: -20, playing: true }, first - 1);
    r.next();
    assert.equal(r.doneOnArrival(), false);
  });
  it('‹ BACK onto step 1 with the sound playing: not done on arrival (the student went back to do it)', () => {
    const s = { ...START, playing: true };
    const r = F.createWalkRunner(walk, s, first + 1);
    assert.equal((r.view() as V).n, 2);
    r.back();
    assert.equal((r.view() as V).n, 1);
    assert.equal(r.doneOnArrival(), false);
  });
  it('a step that does not ask for ▶ is never done on arrival (step 2, ATTACK, reached with the sound playing)', () => {
    const s = { ...START, playing: true };
    const r = F.createWalkRunner(walk, s, first - 1);
    r.next();
    r.setState(s);
    assert.equal((r.view() as V).n, 2);
    assert.equal(r.doneOnArrival(), false);
  });
  it('the host judges a forward arrival at once (WalkthroughHost)', () => {
    const host = read('src/features/lab/walkthrough/WalkthroughHost.tsx');
    assert.match(host, /if \(runnerRef\.current\?\.doneOnArrival\(\)\) setArrival\(\(n\) => n \+ 1\);\n  \}, \[at, view\?\.kind\]\);/);
    assert.match(host, /\}, \[state, dragging, arrival, poke,/);
  });
});
