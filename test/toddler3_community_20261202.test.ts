/**
 * Owner rulings round (2026-12-02), area: community.
 * Ruling: DECLINE / WITHDRAW confirm first, with the drafted words
 * "Decline this request? They are not told why." / "Withdraw your request?".
 * ACCEPT stays one tap.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/screens/directory/RequestsView.tsx', 'utf8').replace(/\r\n/g, '\n');

const actBody = (() => {
  const start = src.indexOf('const act = useCallback(');
  assert.ok(start > 0, 'act handler found');
  const end = src.indexOf('[load, runAct]', start);
  assert.ok(end > start, 'act handler end found');
  return src.slice(start, end);
})();

test('the drafted confirm words are exact', () => {
  assert.match(src, /DECLINE_CONFIRM = \{ title: 'Decline this request\?', body: 'They are not told why\.' \}/);
  assert.match(src, /WITHDRAW_CONFIRM = \{ title: 'Withdraw your request\?'/);
});

test('DECLINE asks first, through the house confirmDialog', () => {
  assert.match(actBody, /action === 'decline'[\s\S]*?confirmThen\(DECLINE_CONFIRM\.title, DECLINE_CONFIRM\.body, 'Decline', send/);
  assert.match(src, /confirmDialog\(title, body, yes, onYes, opts\)/, 'confirmThen is the house confirmDialog');
  assert.doesNotMatch(src, /Alert\.alert/);
});

test('WITHDRAW asks first', () => {
  assert.match(actBody, /action === 'withdraw'[\s\S]*?confirmThen\(WITHDRAW_CONFIRM\.title, WITHDRAW_CONFIRM\.body, 'Withdraw', send/);
});

test('ACCEPT stays one tap, and the answer is only sent from `send` (inside the latch)', () => {
  assert.match(actBody, /\} else \{\n\s*send\(\);/);
  const sends = actBody.match(/respondToRequest\(/g) ?? [];
  assert.equal(sends.length, 1, 'one call site, inside send');
  assert.match(actBody, /const send = \(\) =>\n\s*runAct\(\(\) =>\n\s*respondToRequest\(t\.id, action\)/);
});

test('the pills still route through act (no direct respondToRequest from a row)', () => {
  assert.match(src, /<Pill label="DECLINE" tone="no" disabled=\{acting\} onPress=\{\(\) => onAct\(t, 'decline'\)\} \/>/);
  assert.match(src, /<Pill label="WITHDRAW" tone="no" disabled=\{acting\} onPress=\{\(\) => onAct\(t, 'withdraw'\)\} \/>/);
  assert.equal((src.match(/respondToRequest\(/g) ?? []).length, 1);
});
