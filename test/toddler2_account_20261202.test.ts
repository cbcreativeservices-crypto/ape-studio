/**
 * TODDLER PASS 2 — area #11 account (2026-12-02).
 *
 * 1. PermissionPrompt (pass-1 F1): a screen that closed with the explainer up
 *    (Android BACK behind it, a guard resetting to sign-in, Settings swiped
 *    away) left the caller's `await request()` unanswered for ever — whatever
 *    it held (a busy flag, an in-flight latch) stayed held. Leaving is now
 *    "not now": the unmount answers 'cancelled', and a request whose stored
 *    ask-mode read lands after the screen has gone answers 'cancelled' instead
 *    of opening a popup on nothing.
 *
 * 2. Settings › Reduce animations (pass-1 F2): the row read the PHONE's
 *    reduce-motion per render without subscribing, so switching it from
 *    Control Centre / quick settings with Settings open left the switch, its
 *    hint and the section summary showing the old state. Now subscribed
 *    (subscribeA11y — the store already notified, nothing listened here).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

const read = (p: string) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

describe('toddler pass 2 — account', () => {
  it('PermissionPrompt: an unmount answers the open request "cancelled"', () => {
    const s = read('src/features/permissions/PermissionPrompt.tsx');
    const flow = s.slice(s.indexOf('export function usePermissionFlow'), s.indexOf('export function PermissionPrompt('));
    // The cleanup claims the resolver synchronously and answers it.
    assert.match(
      flow,
      /useEffect\(\(\) => \{\s*mountedRef\.current = true;\s*return \(\) => \{\s*mountedRef\.current = false;\s*const resolve = pendingRef\.current;\s*pendingRef\.current = null;\s*resolve\?\.\('cancelled'\);/,
    );
    // A request that finishes its ask-mode read after the screen has gone is
    // answered, never parked on a popup nobody can see.
    const req = flow.slice(flow.indexOf('const request = useCallback'), flow.indexOf('const onAllow = useCallback'));
    const guard = req.indexOf("if (!mountedRef.current) {\n        resolve('cancelled');\n        return;");
    assert.ok(guard > 0, 'no unmounted guard in request()');
    assert.ok(guard < req.indexOf('pendingRef.current = resolve'), 'guard must run before the resolver is parked');
    assert.ok(guard > req.indexOf('await getAskMode(cap)'), 'guard must run after the stored read');
  });

  it('Settings: the phone reduce-motion flag is subscribed, not read per render', () => {
    const s = read('src/screens/settings/SettingsScreen.tsx');
    assert.match(s, /const osReduceMotion = useSyncExternalStore\(subscribeA11y, osReduceMotionOn, osReduceMotionOn\);/);
    assert.doesNotMatch(s, /osReduceMotionOn\(\)/, 'a per-render read of the OS flag is back');
    const row = s.slice(s.indexOf('<Text style={styles.rowLabel}>Reduce animations</Text>'), s.indexOf('label="Reduce animations"'));
    assert.match(row, /\{osReduceMotion\s*\?/);
    assert.match(row, /on=\{local\.reduceAnimations \|\| osReduceMotion\}/);
    assert.match(row, /disabled=\{osReduceMotion\}/);
  });
});
