/**
 * START OVER (PRACTICE) in a paged lab's CONTENTS did nothing (found
 * 2026-12-15 while applying the owner's answers F3 / B6 / D1): the popup's
 * body, LabContents, owned the modal handoff, and LabContents unmounts the
 * moment CONTENTS closes, so the handoff's unmount cleanup cancelled the very
 * call START OVER had just queued. The handoff now belongs to LabNavBar,
 * which stays mounted. Ratchet: it never moves back into the popup.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createModalHandoff } from '../src/lib/modalHandoff.ts';

const src = readFileSync('src/screens/lab/kit/LabNavBar.tsx', 'utf8').replace(/\r\n/g, '\n');
const bar = src.slice(src.indexOf('export function LabNavBar('), src.indexOf('function LabContents('));
const popup = src.slice(src.indexOf('function LabContents('), src.indexOf('export function LabNextButton('));

describe('START OVER: the modal handoff outlives the CONTENTS popup', () => {
  it('the cause, on the real helper: a handoff cancelled after run() never calls next', () => {
    let fired = 0;
    let pending: (() => void) | null = null;
    const h = createModalHandoff({
      waitMs: 10,
      hold: () => {},
      setTimer: (fn) => { pending = fn; return 1; },
      clearTimer: () => { pending = null; },
    });
    h.run(() => { fired += 1; });
    h.cancel(); // what the popup's unmount did
    (pending as (() => void) | null)?.();
    assert.equal(fired, 0);
    // …and one that is left alone does
    h.run(() => { fired += 1; });
    (pending as (() => void) | null)?.();
    assert.equal(fired, 1);
  });

  it('LabNavBar (always mounted) owns the one handoff and hands it to the popup', () => {
    assert.equal((src.match(/useModalHandoff\(\)/g) ?? []).length, 1);
    assert.match(bar, /const handoff = useModalHandoff\(\);/);
    assert.match(bar, /\{contentsOpen \? <LabContents nav=\{nav\} maxHeight=\{listMax\} noun=\{noun\} handoff=\{handoff\} \/> : null\}/);
  });

  it('the popup, which unmounts on close, never creates a handoff of its own', () => {
    assert.doesNotMatch(popup, /useModalHandoff/);
    assert.match(popup, /handoff: \(next: \(\) => void\) => void;/);
  });

  it('START OVER still closes CONTENTS first, then runs the reset through the handoff', () => {
    assert.match(popup, /const run = nav\.reset\?\.run;\n\s*nav\.setContentsOpen\(false\);\n\s*if \(run\) handoff\(run\);/);
  });
});
