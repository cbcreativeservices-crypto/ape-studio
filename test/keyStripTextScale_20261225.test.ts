/**
 * The drawing's KEY keeps its own text size (owner 2026-12-25 "fix the KEY words for OTA 23").
 * Its rows have a fixed height, so text grown by the phone's setting did not fit and Android shrank it to about
 * 4 pt. Every <Text> inside a KEY strip therefore carries allowFontScaling={false}.
 * maxFontSizeMultiplier={1} is not enough: Android still grows lineHeight, and the words stayed tiny (seen on the Pixel).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const KEYS: [string, string][] = [
  ['src/screens/lab/grounding/art/circuit/scene.tsx', 'function KeyStrip('],
  ['src/screens/lab/grounding/art/keyStripA/scene.tsx', 'export function KeyStripA('],
  ['src/screens/lab/grounding/art/sharedB/parts.tsx', 'export function KeyStrip('],
  ['src/screens/lab/electronics/bench/KeyStripEW.tsx', 'export function KeyStripEW('],
];

for (const [file, head] of KEYS) {
  test(`${file}: the phone text size does not change the KEY`, () => {
    const src = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
    const start = src.indexOf(head);
    assert.ok(start >= 0, `${head} not found`);
    const body = src.slice(start, src.indexOf('\n}\n', start));
    const all = body.match(/<Text[\s>]/g) ?? [];
    const held = body.match(/<Text allowFontScaling=\{false\}/g) ?? [];
    assert.ok(all.length >= 5, 'the KEY texts were found');
    assert.equal(held.length, all.length);
  });
}
