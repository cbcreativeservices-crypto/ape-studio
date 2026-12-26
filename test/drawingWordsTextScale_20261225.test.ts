/**
 * Words drawn over a drawing keep their own text size (owner 2026-12-25 "fix the drawing words for OTA 23").
 * They sit at fixed places in fixed heights: at the phone's large text setting they overlapped, were cut, or Android
 * shrank them to about 4 pt. FULL SCREEN is how a drawing's words get bigger. Reading text under a drawing still grows.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const LAB = 'src/screens/lab';
/** Panels in an art folder that are reading text or buttons, not words on the drawing: they grow with the phone. */
const GROWS: Record<string, number> = {
  'src/screens/lab/safety/art/rehearsalRoom/scene.tsx': 2,
  'src/screens/lab/safety/art/venuePlan/scene.tsx': 1,
};

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : e.name.endsWith('.tsx') ? [join(dir, e.name)] : []));
}

const code = (f: string) =>
  readFileSync(f, 'utf8')
    .split(/\r?\n/)
    .filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l))
    .join('\n');

test('every word on a drawing in the three labs ignores the phone text size', () => {
  const dirs = ['safety/art', 'grounding/art', 'electronics/art', 'electronics/bench', 'electronics/benches'];
  let seen = 0;
  for (const f of dirs.flatMap((d) => files(join(LAB, d)))) {
    const src = code(f);
    const all = (src.match(/<Text[\s>]/g) ?? []).length;
    const held = (src.match(/<Text allowFontScaling=\{false\}/g) ?? []).length;
    seen += all;
    assert.equal(all - held, GROWS[f.replace(/\\/g, '/')] ?? 0, f);
  }
  assert.ok(seen > 60, 'the drawing words were found');
});

test('the shared figure labels and the letters in a KEY mark ignore it too', () => {
  const src = code('src/screens/lab/grounding/pages/DecisionCards.tsx');
  const labels = src.slice(src.indexOf('export function FigLabels('), src.indexOf('export function FigureCanvas('));
  assert.match(labels, /<Text allowFontScaling=\{false\}/);
  assert.equal((labels.match(/<Text[\s>]/g) ?? []).length, 1);
  for (const s of ['swBoxText', 'swLetterText', 'swChipText']) assert.ok(src.includes(`<Text allowFontScaling={false} style={[styles.${s}`), s);
});
