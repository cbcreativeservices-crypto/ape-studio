// Owner 2026-12-06, "fix the sine gap", then "Remove it on NOISE": on SINE and PINK NOISE the Compression
// display's IN, OUT and GR graph showed a blank strip just ahead of the moving NOW bar (the scope's erase gap),
// which read as a break in a steady sound. Both sweeps now draw unbroken (the CLICK and the SOUND EVENT use
// their own drawings and never had this strip).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/screens/lab/fxAnim.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

function body(name: string): string {
  const i = src.indexOf(name);
  assert.ok(i >= 0, `${name} not found`);
  return src.slice(i, i + 4000);
}

test('the wave sweep (IN and OUT) leaves no blank strip ahead of the NOW bar', () => {
  const b = body('function compSweepHalf(');
  assert.doesNotMatch(b.slice(0, b.indexOf('\n}\n')), /cols - gap|const gap =/);
});

test('the GR graph sweep leaves no blank strip ahead of the NOW bar', () => {
  const i = src.indexOf('// A LEFT-TO-RIGHT SWEEP (owner 2026-12-01');
  assert.ok(i >= 0);
  // 2026-12-09: the paths are built with Skia.PathBuilder, returned as p.build() / bar.build().
  const end = src.indexOf('return { area: p.build(), bar: bar.build(), dbNow: depth[cols - 1] };', i);
  assert.ok(end > i, 'the sweep ends where it returns its paths');
  const b = src.slice(i, end);
  assert.doesNotMatch(b, /cols - gap|const gap =/);
  assert.match(b, /ahead of it is the last sweep, unbroken/);
});

test('no sweep in fxAnim cuts the 3% erase strip any more', () => {
  assert.doesNotMatch(src, /Math\.round\(cols \* 0\.03\)/);
});
