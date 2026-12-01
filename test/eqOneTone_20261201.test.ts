/**
 * Owner 2026-12-01, EQ Lab top display. After "two center lines … does not
 * look real" (summed 150 Hz + 1 kHz + 6 kHz), then "no new concepts of how it
 * looks/works" (lanes, bars rejected) and "RESPECT the center line!!!!", the
 * owner picked A: ONE steady test tone. Gray IN → green EQ → amber OUT on one
 * center line, the same look as every other lab; OUT is the same tone, louder
 * or quieter by the exact linear gain at 1 kHz, so its wave is bigger or
 * smaller (owner 2026-12-01: a sound gets louder, never "taller").
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const code = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const anim = code('src/screens/lab/fxAnim.tsx');
const eq = anim.slice(anim.indexOf('function EqFlow('), anim.indexOf('// ─────────────────────────────────────────────────── time-domain sources ──'));

test('one steady 1 kHz tone, centered on the scene’s one zero line (no lanes, no mix)', () => {
  assert.match(anim, /const EQ_TONE_HZ = 1000;/);
  assert.match(eq, /<FlowScene w=\{w\} h=\{hw\} label=\{label\}>/, 'the scene draws its single center line');
  assert.match(eq, /const y = hw \/ 2 - A \* Math\.sin\(k \* \(x - s\)\);/, 'IN: a sine on the center line');
  assert.match(eq, /const y = hw \/ 2 - amp \* Math\.sin\(k \* \(x - s\)\);/, 'OUT: the same sine on the same line');
  assert.doesNotMatch(anim, /EQ_COMP_FREQS|EQ_LANE_|laneLines/);
});

test('OUT height is the exact linear gain at the tone (honest), and +12 dB still fits', () => {
  assert.match(eq, /Math\.min\(Math\.pow\(10, eqResponseDb\(bands, EQ_TONE_HZ\) \/ 20\), 4\)/);
  assert.match(eq, /const amp = A \* g\.value;/);
  assert.match(anim, /const EQ_TONE_IN = 0\.24;/);
  assert.ok(0.24 * 4 <= 1, '+12 dB (×4) stays inside the half-height');
});

test('the strip marks the tone with one dot, and every word says one tone', () => {
  assert.match(eq, /dots\.addCircle\(dotX, dotY, 3\);/);
  assert.match(eq, /const dotX = eqCurveX\(EQ_TONE_HZ, x0, x1\);/);
  assert.match(eq, />the test tone<\/Text>/);
  const walk = code('src/screens/lab/walks/eqWalk.ts');
  assert.match(walk, /a steady 1 kHz \(1,000 hertz\) test tone enters at IN/);
  for (const p of ['src/screens/lab/walks/eqWalk.ts', 'src/features/lab/guidedLessons/content.ts', 'src/screens/lab/fxLabConfigs.tsx', 'src/screens/lab/eq/equalizerScreenGuides.ts']) {
    assert.doesNotMatch(code(p), /three test tones|test wave of three tones|one per lane|150 Hz, 1k and 6k dots|150 Hz · 1k · 6k tones/, p);
  }
});

test('the display card lights only the wave and HIDES the EQ CURVE strip until its own card (owner 2026-12-01)', () => {
  const walk = code('src/screens/lab/walks/eqWalk.ts');
  assert.match(walk, /\.map\(\(c\) => \(\{ \.\.\.c, anchor: 'glass:wave' as const, hide: \['glass:curve' as const\] \}\)\)/);
  assert.match(walk, /wave: \{ x: 0, y: 0\.062, w: 1, h: 0\.366 \}/);
  const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  assert.match(host, /const hideKey = view\?\.kind === 'tour' \? \(view\.card\.hide \?\? \[\]\)\.join\('\|'\) : '';/);
  assert.match(host, /hidePane: \{ position: 'absolute', backgroundColor: '#000'/);
  assert.match(code('src/features/lab/walkthrough/types.ts'), /hide\?: AnchorId\[\];/);
});
