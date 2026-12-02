/**
 * Toddler run P1, area #1 home (2026-12-01 night). Pins the fixes made in the
 * home area. Source-level checks (line endings normalised — Windows checkouts
 * are CRLF).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const read = (p: string) => readFileSync(join(process.cwd(), p), 'utf8').replace(/\r\n/g, '\n');

test('homeCardsStore: a bundle add counts TOPICS only, never the Start Here slot marker', () => {
  const src = read('src/features/home/homeCardsStore.ts');
  const fn = src.slice(src.indexOf('export function toggleHomeBundle'), src.indexOf('/** Drop a bundle from Home'));
  assert.ok(fn.length > 0, 'toggleHomeBundle found');
  // The pre-check (homeCardCount) and the queued write must agree on the cap,
  // or the tap says 'added' while the write refuses.
  assert.match(fn, /homeCardCount\(\) >= HOME_MAX/);
  assert.match(fn, /b\.length \+ topicsView\(listStore\.get\(\)\)\.length >= HOME_MAX/);
  assert.doesNotMatch(fn, /b\.length \+ listStore\.get\(\)\.length/);
});
