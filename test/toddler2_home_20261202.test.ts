/**
 * Toddler run pass 2, area home (2026-12-02). Source pins for the pass-2 fixes.
 *
 * N1 — the exit flows (Membership and billing, Cancel membership, Delete
 * account) send the person to
 * the store's subscription page, i.e. the app goes to the BACKGROUND. That is
 * exactly when a pending OTA update reloads the app (features/updates/
 * autoUpdate.ts watchForPendingUpdate), which threw away the cancel flow's
 * promised check on return and a deletion still in flight. All three hold
 * the reload while they are open, like QuizScreen / FinalExamScreen.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

for (const [file, reason] of [
  ['src/screens/exit/CancelMembershipScreen.tsx', 'cancel'],
  ['src/screens/exit/DeleteAccountFlowScreen.tsx', 'delete'],
  ['src/screens/exit/MembershipBillingScreen.tsx', 'billing'],
] as const) {
  test(`N1 ${file}: holds the OTA background reload while open`, () => {
    const src = read(file);
    assert.match(src, /import \{ holdUpdateReload \} from '\.\.\/\.\.\/features\/updates\/autoUpdate';/);
    // Mount-scoped: the release is the effect's cleanup, so leaving the flow frees it.
    assert.match(src, new RegExp(`useEffect\\(\\(\\) => holdUpdateReload\\('${reason}'\\), \\[\\]\\);`));
  });
}

test('N1 the hold really blocks the background reload (autoUpdate contract)', async () => {
  const hold = await import('../src/features/updates/autoUpdate.ts');
  hold.clearUpdateReloadHoldsForTest();
  const release = hold.holdUpdateReload('cancel');
  assert.equal(hold.isUpdateReloadHeld(), true);
  release();
  assert.equal(hold.isUpdateReloadHeld(), false);
});
