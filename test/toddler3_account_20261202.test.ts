/**
 * Owner rulings 2026-12-02 — area "account" (rulings fix round after the two
 * toddler runs). Each test pins one ruling.
 *
 * 1. Top 5 #2 [OWNER]: the policy link is "Terms of Service" (legal ruling L4's
 *    name) — Paywall, and every other link to the same page (sign-up, Settings).
 * 2. Permission popup checkbox reads "Remember my choice" (it stores either answer).
 * 3. Redeem a code: REDEEM is disabled until something is typed.
 * 4. Redeem a code already active: title "Already active", never "Code applied".
 * 5. "Redeem an offer code": sign-in checked first; a confirmed no-account
 *    session sees "Sign in to redeem a code."; a stalled read still opens.
 * 6. Study Access sheet: the weekly glossary number comes from GLOSSARY_WEEKLY_LIMIT.
 * 7. Guest Mode refused because the keychain kept the sign-in: honest words.
 * 8. Settings › Sign out failed the same way: the same honest words (checker,
 *    lead decision under "rest: your recommended").
 * (Top 5 #4, the account wipe on an unreadable marker: keep — no change.)
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { OFFER_CODE_SIGN_IN } from '../src/features/commercial/paywallCopy.ts';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const paywall = read('src/screens/commercial/PaywallScreen.tsx');
const settings = read('src/screens/settings/SettingsScreen.tsx');
const auth = read('src/screens/auth/AuthScreen.tsx');

test('1. one name for the terms page: "Terms of Service", matching the assent line', () => {
  for (const [name, src] of [['Paywall', paywall], ['Settings', settings], ['Auth', auth]] as const) {
    assert.doesNotMatch(src, /Terms of Use/, `${name} still says Terms of Use`);
  }
  assert.equal(paywall.split('<Text style={styles.policyLink}>Terms of Service</Text>').length, 3, 'both Paywall faces');
  assert.match(settings, /\['terms', 'Terms of Service'\]/);
  assert.match(auth, /accessibilityLabel="Terms of Service"/);
  assert.match(read('src/features/commercial/legalCopy.ts'), /you agree to the Terms of Service/);
});

test('2. the permission checkbox says what it does: remembers either answer', () => {
  const p = read('src/features/permissions/PermissionPrompt.tsx');
  assert.match(p, /<Text style=\{styles\.rememberText\}>Remember my choice<\/Text>/);
  assert.doesNotMatch(p, /Always allow — don’t ask me again/);
  // Unchanged behaviour the label now describes: ticked + NOT NOW stores 'never'.
  assert.match(p, /if \(always\) await setAskMode\(cap, 'never'\);/);
});

test('3. REDEEM is disabled while the code field is empty', () => {
  assert.match(settings, /<StudioButton label="Redeem" variant="primary" onPress=\{submitRedeem\} disabled=\{!redeemCode\.trim\(\)\} \/>/);
});

test('4. a code already on this account reads "Already active"', () => {
  assert.match(
    settings,
    /const title = res\.status === 'already_active' \? 'Already active' : res\.ok \? 'Code applied' : 'Code not applied';\n\s+notify\(title, /,
  );
});

test('5. offer code: sign-in first; a guest is told to sign in, an unknown read still opens', () => {
  const p = read('src/features/commercial/purchase.ts');
  assert.match(p, /export type OfferCodeResult = 'opened' \| 'unavailable' \| 'error' \| 'signed_out';/);
  const fn = p.slice(p.indexOf('export async function openStoreOfferCode'));
  const check = fn.indexOf("safeSessionResult(supabase.auth.getSession(), 'iap/offerCode')");
  assert.ok(check > 0 && check < fn.indexOf('openRedeemOfferCode!()'), 'session read before the store sheet');
  assert.match(fn, /if \(!timedOut && !isRealAccount\(got\.data\.session\)\) return 'signed_out';/);
  assert.match(OFFER_CODE_SIGN_IN.body, /^Sign in to redeem a code\. /);
  for (const src of [paywall, settings]) {
    assert.match(src, /if \(r === 'signed_out'\) \{\n\s+\/\/[^\n]*\n(?:\s+\/\/[^\n]*\n)?\s+confirmDialog\(\n\s+OFFER_CODE_SIGN_IN\.title,\n\s+OFFER_CODE_SIGN_IN\.body,\n\s+'Sign in',/);
  }
});

test('6. Study Access sheet: the weekly number is the real limit, not a typed 14', () => {
  const s = read('src/features/commercial/StudyAccessSheet.tsx');
  assert.doesNotMatch(s, /\(14 definitions/);
  assert.match(s, /\(\{glossaryWeeklyLimit\(\)\} definitions a/);
  assert.match(s, /require\('\.\.\/glossary\/glossaryCap'\)[^\n]*\.GLOSSARY_WEEKLY_LIMIT/);
});

test('7. Guest Mode refused by a stuck keychain says so, not "check your connection"', () => {
  const api = read('src/features/auth/api.ts');
  assert.match(api, /if \(removed === 'threw'\) return \{ error: new Error\(SIGN_OUT_STUCK_MESSAGE\) \};/);
  assert.match(api, /export const SIGN_OUT_STUCK_WORDS =\n\s+'This phone couldn’t remove your saved sign-in, so you are still signed in\. Close the app, open it again, and try again\.';/);
  assert.match(auth, /outError\.message === SIGN_OUT_STUCK_MESSAGE\n\s+\? SIGN_OUT_STUCK_WORDS\n\s+: 'Couldn’t reach the Academy — check your connection and try again\.',/);
});

test('8. Settings › Sign out after a stuck keychain: the same honest words; connection words otherwise', () => {
  const api = read('src/features/auth/api.ts');
  const fn = api.slice(api.indexOf('export async function signOutStuckOnPhone'));
  // An auth-js error or a deadline is a connection problem; only a real account
  // that still reads back (never an unknown read) is "still signed in".
  assert.match(fn, /if \(msg !== SIGN_OUT_STUCK_MESSAGE && \('__isAuthError' in e \|\| \/timeout\/i\.test\(msg\)\)\) return false;/);
  assert.match(fn, /return !timedOut && isRealAccount\(result\.data\.session\);/);
  assert.match(
    settings,
    /'Couldn’t sign out',\n\s+\(await signOutStuckOnPhone\(error\)\)\n\s+\? SIGN_OUT_STUCK_WORDS\n\s+: 'We couldn’t reach the Academy to sign you out — check your connection and try again\.',/,
  );
});
