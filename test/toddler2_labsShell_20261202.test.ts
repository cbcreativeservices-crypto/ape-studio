/**
 * Toddler bug-test pass 2, area labsShell (2026-12-02). Each block pins one
 * fix; see the side-session log TODDLER_P2_labsShell.md.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('LS2-1 LabEndScreen NEXT-LAB card: a lab already in the stack is gone back to, never pushed twice', () => {
  const s = read('src/screens/lab/kit/LabEndScreen.tsx');
  const body = s.slice(s.indexOf('const openNext = () => {'), s.indexOf('const jumpTo ='));
  it('navigates with { pop: true }', () => {
    assert.match(body, /\.navigate\(\s*next\.route,\s*undefined,\s*\{ pop: true \},?\s*\)/);
    assert.doesNotMatch(body, /\.navigate\(next\.route\)/);
  });
  it('still claims the one shared exit window first', () => {
    assert.match(body, /if \(!next \|\| !claimLabLeave\(\)\) return;/);
  });
});

describe('LS2-2 HeaderPlayButton: the latch never stays shut after a gesture ends', () => {
  const s = read('src/screens/lab/LabShell.tsx');
  const a = s.indexOf('export function HeaderPlayButton(');
  const body = s.slice(a, s.indexOf('export function HeaderTextButton(', a));
  it('a cancelled touch opens the latch', () => {
    assert.match(body, /onTouchCancel=\{\(\) => \{\n\s*touchLiveRef\.current = false;\n(?:\s*\/\/[^\n]*\n)*\s*firedRef\.current = false;\n\s*\}\}/);
  });
  it('after a backup press, a grace timer (cleared by the next touch) opens the latch', () => {
    assert.match(
      body,
      /press\('backup'\);\n\s*backupRef\.current = setTimeout\(\(\) => \{\n\s*backupRef\.current = null;\n\s*firedRef\.current = false;\n\s*touchLiveRef\.current = false;\n\s*\}, 1000\);/,
    );
    // The next touch still kills any pending timer first.
    assert.match(body, /const burst = \(e: GestureResponderEvent\) => \{\n\s*if \(backupRef\.current\) \{\n\s*clearTimeout\(backupRef\.current\);/);
  });
});
