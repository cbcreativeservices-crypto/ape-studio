// Owner 2026-12-08, "Yes, fix it": on a DONE card the idle row ("Skip this step ›" + "Show me") came up after
// WALK_IDLE_MS, pushed NEXT TASK › up and put "Show me" where NEXT TASK › had been, so one tap did the next step
// for the student. The idle clock must not run while the NOTICE is up, and the row must not show under it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/features/lab/walkthrough/WalkthroughHost.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('the idle clock does not run while a NOTICE is up', () => {
  assert.match(src, /const noticeUp = view\?\.kind === 'do' && view\.notice != null;/);
  assert.match(src, /if \(!isDo \|\| idle \|\| noticeUp\) return undefined;/);
  assert.match(src, /\}, \[isDo, idle, at, noticeUp\]\);/);
});

test('the idle clock restarts when the NOTICE folds away', () => {
  assert.match(src, /if \(!noticeUp\) lastActRef\.current = Date\.now\(\);\n  \}, \[noticeUp\]\);/);
});

test('the idle row is never passed in while a NOTICE is up', () => {
  assert.match(src, /idle=\{idle && view\.kind === 'do' && view\.notice == null\}/);
  assert.doesNotMatch(src, /idle=\{idle && view\.kind === 'do'\}/);
});
