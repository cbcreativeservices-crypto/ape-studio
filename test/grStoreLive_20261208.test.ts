/**
 * Finding 2 (owner's 12-08 sound-on Compression run): the live GR readout and
 * meter came late against the drawing. Cause, measured on the Pixel: every
 * 50 ms GR reading was root state of FxLabScreen, so the whole lab re-rendered
 * (150–300 ms of JS each) and readings landed 170–310 ms apart during a note.
 * The fix: a small GR store; only the bezel GR cell, the ladder and the meter
 * subscribe. After it, 519 readings with one gap over 120 ms.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createGrStore, GR_STORE_MIN_STEP_DB } from '../src/screens/lab/grStore.ts';

const code = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('grStore · the live GR value', () => {
  it('notifies on a real move, skips a move the 0.1 dB readout cannot show', () => {
    const s = createGrStore();
    let n = 0;
    const off = s.subscribe(() => n++);
    s.set(3);
    assert.equal(n, 1);
    assert.equal(s.get(), 3);
    s.set(3 + GR_STORE_MIN_STEP_DB / 2);
    assert.equal(n, 1, 'an invisible move does not notify');
    assert.equal(s.get(), 3);
    s.set(3.2);
    assert.equal(n, 2);
    off();
    s.set(9);
    assert.equal(n, 2, 'unsubscribed');
  });
  it('a return to 0 always lands, even from a tiny value', () => {
    const s = createGrStore();
    s.set(0.04 + 0.03);
    let n = 0;
    s.subscribe(() => n++);
    s.set(0.04 + 0.03 - 0.01);
    assert.equal(n, 0);
    s.set(0);
    assert.equal(n, 1);
    assert.equal(s.get(), 0);
  });
  it('ignores a non-number reading', () => {
    const s = createGrStore();
    s.set(4);
    s.set(Number.NaN);
    s.set(Number.POSITIVE_INFINITY);
    assert.equal(s.get(), 4);
  });
  it('the bezel text reads the store with one decimal', () => {
    const s = createGrStore();
    assert.equal(s.live.get(), '0.0 dB');
    s.set(8.74);
    assert.equal(s.live.get(), '8.7 dB');
  });
});

describe('FxLabScreen · a GR reading re-renders only the GR readouts', () => {
  const fx = code('src/screens/lab/FxLabScreen.tsx');
  it('no GR in the lab’s own state; the poll writes the store', () => {
    assert.ok(!/setGrDb|useState\(0\);\s*\/\/ GR/.test(fx));
    assert.match(fx, /const \[grStore\] = useState\(createGrStore\);/);
    assert.match(fx, /grStore\.set\(v\);/);
    assert.match(fx, /grStore\.set\(0\);/);
  });
  it('the cell, the ladder and the meter subscribe themselves', () => {
    assert.match(fx, /\.\.\.\(running \? \{ live: grStore\.live \} : \{\}\)/);
    assert.match(fx, /const grDb = useGr\(grStore\);/);
    assert.match(fx, /<GrMeterLive\s+store=\{grStore\}/);
  });
  it('the bezel cell reads a live value itself, sound-off words still win', () => {
    const b = code('src/screens/lab/rack/BezelReadouts.tsx');
    assert.match(b, /const live = silent \? undefined : built\.live;/);
    assert.match(b, /useSyncExternalStore\(live\?\.subscribe \?\? NO_LIVE/);
  });
});
