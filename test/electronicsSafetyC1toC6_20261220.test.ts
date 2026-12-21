/**
 * Electronics Workbench: the owner's "Apply C1–C6" (2026-12-20) [MD:D89].
 * The six safety-wording HOLDs of the critical-items checklist, pinned.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

// The engine calls the Calculator Lab, whose files use extensionless imports.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const { capacitorFit } = await import('../src/screens/lab/electronics/engine/rc.ts');

const D = 'src/screens/lab/electronics/data/';
const read = (f: string) => readFileSync(D + f, 'utf8').replace(/\r\n/g, '\n');
/** The source of one choice, from its id to the end of its object. */
const choice = (f: string, id: string) => {
  const s = read(f);
  const i = s.indexOf(`id: '${id}'`);
  assert.ok(i > 0, `${f}: ${id}`);
  return s.slice(i, s.indexOf('},', i));
};

describe('C1–C6: the safety words match what the bench does', () => {
  it('C1 · Case A says what the test does, never that this bench refuses it', () => {
    const c = choice('caseA.ts', 'ca_hz_plugged');
    assert.match(c, /gives a wrong reading and can damage the meter or the equipment/);
    assert.match(c, /Unplug both ends first\./);
    assert.doesNotMatch(c, /is refused/);
    assert.match(c, /dangerous: true/);
  });
  it('C2 · Case C has no clip control, so nothing is "refused"', () => {
    const c = choice('caseC.ts', 'cc_hz_clip_anywhere');
    assert.match(c, /On this bench the clip stays on REF\./);
    assert.doesNotMatch(c, /refuses/);
  });
  it('C3 · Lesson 1: removing the protective earth is a dangerous choice', () => {
    assert.match(choice('lesson01.ts', 'b_low_voltage'), /dangerous: true/);
    assert.doesNotMatch(choice('lesson01.ts', 'c_always'), /dangerous/);
  });
  it('C4 · Lesson 9: both "it is already empty" answers are dangerous choices', () => {
    assert.match(choice('lesson09.ts', 'b_empty'), /dangerous: true/);
    assert.match(choice('lesson09.ts', 'c_one_tau'), /dangerous: true/);
    assert.doesNotMatch(choice('lesson09.ts', 'a_may_hold'), /dangerous/);
  });
  it('C5 · Lesson 20: a replacement fuse matches type AND rating', () => {
    assert.match(choice('lesson20.ts', 'c_find_cause'), /only a fuse of the type and rating the maker specifies ever goes back in/);
  });
  it('C6 · a capacitor rated exactly at the circuit voltage is refused; just above it fits', () => {
    const at = (ratedVolts: number) => capacitorFit({ polarized: true, orientation: 'correct', ratedVolts, circuitVolts: 5 });
    const equal = at(5);
    assert.equal(equal.ok, false);
    if (!equal.ok) {
      assert.equal(equal.reason, 'rating_too_low');
      assert.match(equal.message, /not rated above the circuit voltage/);
    }
    assert.equal(at(4).ok, false);
    assert.equal(at(5.1).ok, true);
    assert.equal(at(16).ok, true, 'the bench’s own 16 V part');
  });
});
