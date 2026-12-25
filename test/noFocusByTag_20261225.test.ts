import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// Pixel, 2026-12-25: the app crashed natively (SIGSEGV in
// UIManager::findShadowNodeByTag_DEPRECATED). In RN 0.86 that by-number lookup
// races the renderer. Screen-reader focus goes by instance instead:
// AccessibilityInfo.sendAccessibilityEvent(ref.current, 'focus').
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );

test('no screen-reader focus by view number (native crash in RN 0.86)', () => {
  const bad = files('src').filter((f) => /\.setAccessibilityFocus\s*\(|\bfindNodeHandle\s*\(/.test(readFileSync(f, 'utf8').replace(/\r\n/g, '\n')));
  assert.deepEqual(bad, []);
});
