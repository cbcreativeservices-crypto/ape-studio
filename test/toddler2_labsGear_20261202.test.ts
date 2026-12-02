/**
 * Toddler pass 2 — labsGear (area #6), 2026-12-02. Each block pins one fix.
 * Source-reading tests normalise line endings (Windows checkouts are CRLF).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const src = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => src(p).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('share / print sheets in this area open through lib/shareSheet (carry-in a)', () => {
  const ga = code('src/screens/lab/gameaudio/pages/p22Capstone.tsx');
  assert.ok(!/Share\.share\(/.test(ga), 'the capstone summary no longer opens a raw Share.share');
  assert.match(ga, /await shareText\(\{ message \}\);/);
  assert.match(ga, /import \{ shareText \} from '\.\.\/\.\.\/\.\.\/\.\.\/lib\/shareSheet';/);

  const sp = code('src/features/stageplot/spExport.ts');
  assert.match(sp, /await openSystemSheet\(\(\) => share\.shareAsync\(/);
  assert.match(sp, /await openSystemSheet\(\(\) => print\.printAsync\(/);
  assert.equal((sp.match(/\.shareAsync\(/g) ?? []).length, 1);
  assert.equal((sp.match(/\.printAsync\(/g) ?? []).length, 1);

  // packet.ts stays React-Native-free (node tests import it): the screen hands it the opener.
  const packet = code('src/features/production/packet.ts');
  assert.ok(!/lib\/shareSheet|from 'react-native'/.test(packet));
  assert.match(packet, /openSheet: <T>\(open: \(\) => Promise<T>\) => Promise<T> = \(open\) => open\(\)/);
  assert.match(packet, /await openSheet\(\(\) =>\s*share\.shareAsync\(/);
  const screen = code('src/screens/lab/production/ProductionPacketScreen.tsx');
  assert.match(screen, /exportPacketPdf\(\{ project: printed, stages: built\.stages, report: built\.report \}, openSystemSheet\)/);
  assert.match(screen, /import \{ openSystemSheet \} from '\.\.\/\.\.\/\.\.\/lib\/shareSheet';/);
});

test('a rack action key can be disabled: dimmed, a no-op, announced as disabled (carry-in b)', () => {
  const types = src('src/screens/lab/rack/rackTypes.ts');
  const action = types.slice(types.indexOf("kind: 'action';"));
  assert.match(action.slice(0, action.indexOf('};')), /disabled\?: boolean;/);

  const unit = code('src/screens/lab/rack/RackUnit.tsx');
  const c = unit.slice(unit.indexOf("case 'action':"));
  const block = c.slice(0, c.indexOf('/>'));
  assert.match(block, /disabled=\{p\.disabled\}/);
  // the leavesFull routing is untouched (sharedHunt13): the key itself refuses the press
  assert.match(block, /onPress=\{p\.leavesFull \? \(\) => leaveFullThen\(p\.onPress\) : p\.onPress\}/);

  const btn = code('src/screens/lab/rack/DockButton.tsx');
  const press = btn.slice(btn.indexOf('const handlePress = useCallback'));
  assert.match(press.slice(0, 80), /if \(disabled\) return;/, 'no haptic, no flash, no walk note');
  assert.match(btn, /disabled && \{ opacity: 0\.45 \}/);
  assert.match(btn, /disabled=\{!!disabled\}/);
  assert.match(btn, /accessibilityState=\{\{ selected: !!selected \|\| !!led, disabled: !!disabled \}\}/);
  assert.match(btn, /aria-disabled=\{!!disabled\}/);
});

test('every AFTER THIS LAB copy in this area goes BACK to a lab already in the stack (carry-in c, mirrors LabEndScreen)', () => {
  const files = [
    'src/screens/lab/stageplot/StagePlotLabScreen.tsx',
    'src/screens/lab/cable/labEndExtras.tsx',
    'src/screens/lab/production/ProductionPacketScreen.tsx',
  ];
  for (const f of files) {
    const s = code(f);
    assert.match(s, /\.navigate\((c\.next!|next)\.route, undefined, \{ pop: true \}\)/, f);
    assert.ok(!/navigate: \(route: string\) => void \}\)\.navigate\((c\.next!|next)\.route\)/.test(s), `${f}: the plain push is gone`);
  }
});
