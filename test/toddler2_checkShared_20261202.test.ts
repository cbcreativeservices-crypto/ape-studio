/**
 * Toddler pass 2 — independent check of area #12 "shared" (2026-12-02).
 * Log: side-session notes TODDLER_P2_CHECK_shared.md.
 *
 * X1 (cross-area, src/features/auth/api.ts): authStorage.removeItem now
 * REJECTS when the keychain could neither delete nor overwrite the stored
 * session. signOutThisDevice / signOutLocalRefusing wrapped `_removeSession`
 * in softDeadline, which turned that rejection into "signed out":
 *  - signOutThisDevice (account deleted / displaced device) now retries the
 *    local half ONCE (never the public signOut(), whose late server answer
 *    could remove a newer sign-in), and still never rejects;
 *  - signOutLocalRefusing (Guest Mode) answers { error } so the caller
 *    re-reads the session instead of wiping into Guest over a stored account.
 * Driven through the real module with a stubbed supabase client.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

const g = globalThis as Record<string, any>;
g.__DEV__ = false;

const API_URL = new URL('../src/features/auth/api.ts', import.meta.url).href;
const SUPABASE_STUB = 'ape-ck2:supabase';
const STUB_SRC = `
  const SB = () => globalThis.__CK2__;
  export const supabase = {
    auth: {
      getSession: async () => ({ data: { session: SB().session }, error: null }),
      admin: { signOut: async () => { SB().revokes += 1; return { error: null }; } },
      _removeSession: async () => {
        SB().removeCalls += 1;
        if (SB().failRemovals > 0) { SB().failRemovals -= 1; throw new Error('keychain refused'); }
        SB().session = null;
      },
      signOut: async () => { SB().publicSignOuts += 1; return { error: null }; },
    },
  };
`;
registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL === API_URL && specifier === '../../lib/supabase') return { url: SUPABASE_STUB, shortCircuit: true };
    if (context.parentURL === API_URL && /^\.{1,2}\//.test(specifier)) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url === SUPABASE_STUB) return { format: 'module', source: STUB_SRC, shortCircuit: true };
    return next(url, context);
  },
});

const SESSION = { access_token: 'tok', user: { id: 'u1', is_anonymous: false } };
function world(failRemovals: number) {
  g.__CK2__ = { session: { ...SESSION }, failRemovals, removeCalls: 0, revokes: 0, publicSignOuts: 0 };
  return g.__CK2__ as { session: unknown; failRemovals: number; removeCalls: number; revokes: number; publicSignOuts: number };
}
const quietWarn = async <T>(run: () => Promise<T>) => {
  const warn = console.warn;
  console.warn = () => {};
  try {
    return await run();
  } finally {
    console.warn = warn;
  }
};

test('X1 signOutThisDevice: a refused local removal is retried once and the session goes', async () => {
  const { signOutThisDevice } = await import(API_URL);
  const w = world(1);
  await signOutThisDevice();
  assert.equal(w.removeCalls, 2, 'the swallowed refusal must be retried');
  assert.equal(w.session, null, 'the device is really signed out after the retry');
  assert.equal(w.publicSignOuts, 0, 'never the public signOut() (its late server answer could remove a newer sign-in)');
});

test('X1 signOutThisDevice: a healthy removal runs once; a stuck one is retried once only and never rejects', async () => {
  const { signOutThisDevice } = await import(API_URL);
  const ok = world(0);
  await signOutThisDevice();
  assert.equal(ok.removeCalls, 1);
  const stuck = world(99);
  await assert.doesNotReject(quietWarn(() => signOutThisDevice()));
  assert.equal(stuck.removeCalls, 2, 'one retry, no loop');
});

test('X1 signOutLocalRefusing (Guest Mode): a refused removal answers { error }, never "signed out"', async () => {
  const { signOutLocalRefusing } = await import(API_URL);
  const stuck = world(1);
  const r = await signOutLocalRefusing(2000);
  assert.ok(r.error, 'the caller must re-read the session instead of wiping into Guest');
  assert.notEqual(stuck.session, null);
  const ok = world(0);
  assert.deepEqual(await signOutLocalRefusing(2000), { error: null });
  assert.equal(ok.session, null);
});

test('X1 source: the retry is the local half only, gated on no newer sign-in', () => {
  const api = readFileSync(new URL(API_URL), 'utf8').replace(/\r\n/g, '\n');
  const fn = api.slice(api.indexOf('export async function signOutThisDevice'), api.indexOf('export async function signOutLocalRefusing'));
  assert.match(fn, /=== 'threw' && gen === signInAttempt && \(await removeLocal\(\)\) === 'threw'/);
  assert.doesNotMatch(fn, /softDeadline\(async \(\) => await auth\._removeSession\?\.\(\), undefined/);
});
