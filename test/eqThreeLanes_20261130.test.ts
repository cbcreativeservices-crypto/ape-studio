/**
 * Owner 2026-11-30 (EQ display): "the wave being animated is weird. it has 2
 * center zero crossing lines … the wave form does not look real". The three
 * tones (150 Hz · 1 kHz · 6 kHz) were summed into one wave, so the 6 kHz tone
 * drew as a solid band riding on the 150 Hz one. Owner pick: three lanes, one
 * per tone, each on its own steady center line; a tone turned up gets taller
 * on OUT, one turned down gets shorter.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const code = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const anim = code('src/screens/lab/fxAnim.tsx');
const eq = anim.slice(anim.indexOf('function EqFlow('), anim.indexOf('// ─────────────────────────────────────────────────── time-domain sources ──'));

test('EQ display: three lanes, each with its own center line; the scene draws no single zero line', () => {
  assert.match(eq, /<FlowScene w=\{w\} h=\{hw\} label=\{label\} zeroY=\{null\}>/);
  assert.match(eq, /\[0, 1, 2\]\.map\(\(i\) => \(\{ y: top \+ laneH \* \(i \+ 0\.5\), half: laneH \/ 2 - 1 \}\)\)/);
  assert.match(eq, /<Path path=\{laneLines\} color=\{ZERO\}/);
});

test('RATCHET: the tones are never summed into one wave again', () => {
  assert.doesNotMatch(eq, /Math\.sin\(k0[^\n]*\+[^\n]*Math\.sin\(k1/);
  assert.doesNotMatch(eq, /a0 \* Math\.sin\(k0/);
});

test('height follows the gain in dB, inside the lane: 0 dB at the IN height, ±12 dB both readable', () => {
  assert.match(anim, /const EQ_LANE_REF = 0\.5;/);
  assert.match(anim, /const EQ_LANE_DB_SPAN = 30;/);
  const frac = (db: number) => Math.min(0.95, Math.max(0.03, 0.5 + db / 30));
  assert.equal(frac(0), 0.5);
  assert.ok(Math.abs(frac(12) - 0.9) < 1e-9);
  assert.ok(Math.abs(frac(-12) - 0.1) < 1e-9);
  assert.ok(frac(6) > frac(0) && frac(-6) < frac(0));
});

test('the strip names the lanes, and the words say lanes, taller and shorter', () => {
  assert.match(anim, /'● = the lanes’ tones: 150 Hz · 1k · 6k, top to bottom'/);
  const walk = code('src/screens/lab/walks/eqWalk.ts');
  assert.match(walk, /three test tones enter at IN, one per lane/);
  assert.doesNotMatch(walk, /test wave of three tones|three-tone test wave/);
  assert.match(code('src/screens/lab/fxLabConfigs.tsx'), /get taller or shorter/);
});
