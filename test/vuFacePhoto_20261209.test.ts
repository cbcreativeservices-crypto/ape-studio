/**
 * The VU meter's photo never goes missing under its scale (owner 2026-12-09:
 * dark scale and needle on black, VU / RMS METER on the Pixel). The photo was an
 * <Image> INSIDE the <Svg>. Cause, from the Pixel's log 2026-12-10: Fresco's
 * bitmap pool was full (PoolSizeViolationException). React Native's own <Image>
 * uses the same pool; expo-image does not.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const vu = read('screens/tools/SkinnedVu.tsx');
const hub = read('screens/tools/hubPreviewsLive.tsx');

test('no VU face draws its photo inside an <Svg>', () => {
  for (const s of [vu, hub]) assert.doesNotMatch(s, /SvgImage|Image as \w+[^;]*react-native-svg/);
});

test('the photo is loaded by expo-image, outside the Fresco pool', () => {
  assert.match(vu, /import \{ Image as ExpoImage \} from 'expo-image';/);
  assert.doesNotMatch(vu, /import \{[^}]*\bImage\b[^}]*\} from 'react-native';/);
});

test('the plate is a plain readable face first, then the photo', () => {
  const p = vu.slice(vu.indexOf('export function VuFacePlate'), vu.indexOf('export function VuSkinGlyph'));
  assert.ok(p.indexOf('fill={PLATE_FACE}') > 0);
  assert.ok(p.indexOf('<ExpoImage source={VU_SKIN}') > p.indexOf('fill={PLATE_FACE}'));
});

test('all three faces (button, meter, Tools tile) put the plate under the scale', () => {
  const faces = [
    vu.slice(vu.indexOf('export function VuSkinGlyph')),
    vu.slice(vu.indexOf('export const SkinnedVu = memo')),
    hub.slice(hub.indexOf('const SPL_STATIC')),
  ];
  for (const f of faces) {
    const plate = f.indexOf('<VuFacePlate');
    assert.ok(plate > 0 && plate < f.indexOf('{SPL_SCALE}'));
    // absolute like the plate, or the web paints the photo over the scale
    assert.match(f.slice(plate, f.indexOf('{SPL_SCALE}')), /<Svg style=\{StyleSheet\.absoluteFill\}/);
  }
});
