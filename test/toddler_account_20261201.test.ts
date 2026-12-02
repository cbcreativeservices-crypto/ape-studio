/**
 * TODDLER PASS 1 — area #11 account (2026-12-01 night).
 *
 * 1. Settings › Feedback & support › Terms of Use / Privacy Policy: a link the
 *    phone would not open was swallowed (`.catch(() => {})`) — the tap did
 *    nothing and said nothing. It now says so in the Paywall's and sign-in
 *    screen's own words (owner 2026-10-03: "if it fails the user needs to know").
 *
 * 2. Settings › Feedback rows: the email's locating block carried
 *    `tier: <entitlement>` straight from the provider, which is the 'anonymous'
 *    boot default until a read lands — a member's report said "tier: anonymous".
 *    Only a KNOWN tier is written now (the provider's setReportedTier rule).
 *
 * 3. Settings › Weekly concept master switch: the optimistic update spread the
 *    closure's `prefs`, so a transport switch (Email) tapped in the same frame
 *    was put back on screen while its server write went through — the bug
 *    setPref was already fixed for (bug pass 3). Now an updater.
 *
 * 4. Sign-in › Reset via email / RESEND CODE: GoTrue's per-address throttle
 *    ("For security purposes, you can only request this after 52 seconds.")
 *    fell through to the generic "We couldn't complete that" — now the house
 *    "Too many attempts — wait a moment" line. And a rate-limited code CHECK
 *    no longer blames the code ("incorrect or expired"), which sent the person
 *    to request a new code the same limit refuses.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { friendlyAuthError } from '../src/features/auth/authErrorCopy.ts';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const SETTINGS = read('src/screens/settings/SettingsScreen.tsx');

describe('toddler account 2026-12-01 — Settings', () => {
  it('Terms / Privacy rows tell the person when the page cannot be opened', () => {
    const at = SETTINGS.indexOf("['privacy', 'Privacy Policy']");
    assert.ok(at > 0, 'the Terms / Privacy rows exist');
    const block = SETTINGS.slice(at, at + 1500);
    assert.doesNotMatch(block, /openURL\([^)]*\)\.catch\(\(\) => \{\}\)/, 'no silent catch on the policy links');
    assert.match(block, /\.catch\(\(\) =>\s*notify\(\s*'Page unavailable'/, 'a failed open says so');
  });

  it('feedback rows send a tier only once it is known', () => {
    assert.match(SETTINGS, /sendFeedback\(kind, undefined, \{ screen: 'Settings', tier: tierKnown \? entitlement : undefined/);
    assert.doesNotMatch(SETTINGS, /tier: entitlement,/);
  });

  it('the Weekly concept switch updates prefs with an updater, not the closure copy', () => {
    const at = SETTINGS.indexOf('const setWeeklyOn = useCallback(');
    assert.ok(at > 0);
    const body = SETTINGS.slice(at, at + 2500);
    assert.doesNotMatch(body, /setPrefs\(\{ \.\.\.prefs,/);
    assert.match(body, /setPrefs\(\(p\) => \(p \? \{ \.\.\.p, notify_weekly_concept: on, push_enabled: on \? true : p\.push_enabled \} : p\)\)/);
  });
});

describe('toddler account 2026-12-01 — sign-in rate limits', () => {
  it('the code-email throttle reads as a wait, not a generic failure', () => {
    for (const m of [
      'For security purposes, you can only request this after 52 seconds.',
      'For security purposes, you can only request this once every 60 seconds',
      'email rate limit exceeded',
    ]) {
      assert.equal(friendlyAuthError({ message: m }), 'Too many attempts — wait a moment and try again.');
    }
  });

  it('a rate-limited code check is not blamed on the code', () => {
    const AUTH = read('src/screens/auth/AuthScreen.tsx');
    assert.ok(
      AUTH.includes("const rateLimited = /too many/i.test(verifyErr) ? verifyErr : null;"),
      'a rate-limit answer is kept as it is',
    );
    assert.match(AUTH, /setError\(\s*rateLimited \?\?/);
  });
});
