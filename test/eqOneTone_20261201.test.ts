/**
 * Owner 2026-12-01, EQ Lab top display. After "two center lines … does not
 * look real" (summed 150 Hz + 1 kHz + 6 kHz), then "no new concepts of how it
 * looks/works" (lanes, bars rejected) and "RESPECT the center line!!!!", the
 * owner picked A: ONE steady test tone. Gray IN → green EQ → amber OUT on one
 * center line, the same look as every other lab; OUT is the same tone, louder
 * or quieter by the exact linear gain at 1 kHz, so its wave is bigger or
 * smaller (owner 2026-12-01: a sound gets louder, never "taller").
 * (wording updated 2026-12-24, text audit)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const code = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const anim = code('src/screens/lab/fxAnim.tsx');
const eq = anim.slice(anim.indexOf('function EqFlow('), anim.indexOf('// ─────────────────────────────────────────────────── time-domain sources ──'));

test('THE SOURCE IS WHAT IT DRAWS (owner 2026-12-01): a sine as that sine, noise as whole-cycle partials, centered on the one zero line', () => {
  assert.match(eq, /<FlowScene w=\{w\} h=\{hw\} label=\{label\}>/, 'the scene draws its single center line');
  assert.match(anim, /if \(src\?\.kind === 'tone'\) return \[\{ f: src\.hz, k: \(PI2 \* EQ_TONE_CYCLES\) \/ w, a: 1, ph: 0 \}\];/);
  assert.match(anim, /out\.push\(\{ f: n \* EQ_NOISE_F0, k: \(PI2 \* n \* 2\) \/ w, a: pink \? 1 \/ Math\.sqrt\(n\) : 0\.45, ph \}\);/, 'whole cycles: every partial n shows 2n cycles across the panel');
  assert.match(eq, /v \+= amps\[j\] \* Math\.sin\(ks\[j\] \* \(x - s\) \+ phs\[j\]\);/, 'IN: the source');
  assert.match(eq, /v \+= amps\[j\] \* gains\[j\] \* Math\.sin\(ks\[j\] \* \(x - s\) \+ phs\[j\]\);/, 'OUT: each part times the band’s gain at its own frequency');
  assert.match(code('src/screens/lab/fxLabConfigs.tsx'), /anim: \(v, src\) => \(\{ kind: 'eq', bands: \[eqBandOf\(v\)\], src: fxSrcOf\(src\) \}\),/);
  assert.doesNotMatch(anim, /EQ_COMP_FREQS|EQ_LANE_|laneLines/);
});

test('OUT is the exact linear gain at each frequency (honest), on the same scale as IN; +12 dB still fits', () => {
  assert.match(eq, /const gains = useMemo\(\(\) => parts\.map\(\(pt\) => Math\.min\(Math\.pow\(10, eqResponseDb\(bands, pt\.f\) \/ 20\), 4\)\), \[parts, bands\]\);/);
  assert.match(eq, /const A = \(\(hw \/ 2 - 6\) \* EQ_TONE_IN\) \/ eqPeak\(parts, null\);/);
  assert.match(anim, /const EQ_TONE_IN = 0\.24;/);
  assert.ok(0.24 * 4 <= 1, '+12 dB (×4) stays inside the half-height');
});

test('the strip marks the band’s CENTER FREQUENCY with one dot (owner 2026-12-01), and the words say what the display draws', () => {
  assert.match(eq, /dots\.addCircle\(dotX, dotY, 3\);/);
  // The dot is the band's center frequency (the middle of the band); on a pass filter, its cutoff.
  assert.match(eq, /const centerHz = bands\.length === 1 \? bands\[0\]\.freq : EQ_TONE_HZ;/);
  assert.match(eq, /const dotX = eqCurveX\(centerHz, x0, x1\);/);
  assert.match(eq, /\{isPass \? 'cutoff frequency' : 'center frequency'\}/);
  const walk = code('src/screens/lab/walks/eqWalk.ts');
  assert.match(walk, /On the display, the sound goes IN, through the green EQ \(EQUALIZER\), and OUT\./);
  assert.match(walk, /The dot is the center frequency, the band’s middle\./);
  for (const p of ['src/screens/lab/walks/eqWalk.ts', 'src/features/lab/guidedLessons/content.ts', 'src/screens/lab/fxLabConfigs.tsx', 'src/screens/lab/eq/equalizerScreenGuides.ts']) {
    assert.doesNotMatch(code(p), /three test tones|test wave of three tones|one per lane|150 Hz, 1k and 6k dots|150 Hz · 1k · 6k tones/, p);
  }
});

test('the display card lights only the wave and HIDES the FREQUENCY GRAPH until its own card (owner 2026-12-01), by the drawing’s own spots', () => {
  const walk = code('src/screens/lab/walks/eqWalk.ts');
  assert.match(walk, /\.map\(\(c\) => \(\{ \.\.\.c, anchor: 'eq\.wave' as const, hide: \['eq\.graph' as const\] \}\)\)/);
  // The drawing registers the spots itself (no glass fractions: they broke on wide screens).
  assert.match(anim, /useGuideRegion\('eq\.wave', waveRef\);/);
  assert.match(anim, /useGuideRegion\('eq\.graph', graphRef\);/);
  assert.doesNotMatch(walk, /glass:|glass: \{/);
  const host = code('src/features/lab/walkthrough/WalkthroughHost.tsx');
  assert.match(host, /const hideKey = view\?\.kind === 'tour' \? \(view\.card\.hide \?\? \[\]\)\.join\('\|'\) : '';/);
  assert.match(host, /hidePane: \{ position: 'absolute', backgroundColor: '#000'/);
  assert.match(code('src/features/lab/walkthrough/types.ts'), /hide\?: AnchorId\[\];/);
});
