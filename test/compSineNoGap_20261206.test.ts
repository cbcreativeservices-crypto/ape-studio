// Owner 2026-12-06, "fix the sine gap": on SINE the Compression display's IN, OUT and GR graph showed a blank
// strip just ahead of the moving NOW bar (the scope's erase gap), which read as a break in a steady tone.
// A sine sweeps with no gap; the CLICK and NOISE keep the short gap.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/screens/lab/fxAnim.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the wave sweep (IN and OUT) leaves no gap on a SINE', () => {
  assert.match(src, /const gap = kind === 1 \? 0 : Math\.max\(2, Math\.round\(cols \* 0\.03\)\);/);
});

test('the GR graph sweep leaves no gap on a SINE', () => {
  assert.match(src, /const gap = sigKind === 1 \? 0 : Math\.max\(2, Math\.round\(cols \* 0\.03\)\);/);
});

test('no other sweep gap in fxAnim ignores the SINE', () => {
  const bare = src.match(/const gap = Math\.max\(2, Math\.round\(cols \* 0\.03\)\);/g) ?? [];
  assert.equal(bare.length, 0);
});
