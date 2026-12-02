/**
 * Toddler pass 2 (2026-12-02), area #9 community. Each block names its fix in
 * NOTES/TODDLER_P2_community.md.
 *
 * The directory api runs for real on a stubbed Supabase client (the house
 * pattern of test/instructorAccountsAndSharing_20261027); screens load React
 * Native, so they are pinned by source text.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { describe, it } from 'node:test';

const g = globalThis as Record<string, any>;
g.__DEV__ = false;

type Ctl = {
  session: unknown;
  sessionMode: 'ok' | 'reject' | 'retryable';
  answer: (name: string) => { data: unknown; error: { message: string } | null };
};

const mod = (src: string) => 'data:text/javascript,' + encodeURIComponent(src);
const SUPABASE = mod(`
  const C = () => globalThis.__T2C__;
  export const supabase = {
    auth: {
      getSession() {
        if (C().sessionMode === 'reject') return Promise.reject(new Error('stalled'));
        if (C().sessionMode === 'retryable') {
          return Promise.resolve({ data: { session: null }, error: { name: 'AuthRetryableFetchError' } });
        }
        return Promise.resolve({ data: { session: C().session }, error: null });
      },
    },
    async rpc(name) { return C().answer(name); },
  };`);
registerHooks({
  resolve(specifier, context, next) {
    if (/(^|\/)lib\/supabase$/.test(specifier)) return { url: SUPABASE, shortCircuit: true };
    if (/(^|\/)storage\/localStoreRegistry$/.test(specifier)) return next(specifier + '.ts', context);
    if (/^\.\.?\/.*(boundedCall|rules|getSessionSafe|api)$/.test(specifier)) return next(specifier + '.ts', context);
    return next(specifier, context);
  },
});

const ACCOUNT = { user: { id: 'auth-1', is_anonymous: false } };
const ANON = { user: { id: 'anon-1', is_anonymous: true } };
const DENIED = { data: null, error: { message: 'permission denied for function directory_search' } };
function set(over: Partial<Ctl>) {
  g.__T2C__ = { session: ACCOUNT, sessionMode: 'ok', answer: () => DENIED, ...over } satisfies Ctl;
}
set({});

const directory = await import('../src/features/directory/api.ts');
const kindsApi = await import('../src/features/directory/kindsApi.ts');

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const SIGN_IN = 'Sign in to use the Pro Registry.';

describe('T2-01 · a directory "Sign in" is believed only when nobody is signed in', () => {
  it('known no session: the sign-in words stay (SIGN IN is right)', async () => {
    set({ session: null });
    const r = await directory.searchDirectory({});
    assert.deepEqual(r, { status: 'error', error: SIGN_IN });
  });

  it('the anonymous meter session counts as nobody', async () => {
    set({ session: ANON, answer: () => ({ data: null, error: { message: 'no account' } }) });
    const r = await directory.saveCommunityProfile(directory.EMPTY_COMMUNITY_PROFILE);
    assert.deepEqual(r, { ok: false, error: SIGN_IN });
  });

  it('a stalled/rejected session read is UNKNOWN: "No connection", never SIGN IN', async () => {
    set({ sessionMode: 'reject' });
    const r = await directory.fetchContactThreads();
    assert.deepEqual(r, { ok: false, error: directory.ACCOUNT_UNREACHED });
  });

  it('a refresh that could not reach the server is UNKNOWN too', async () => {
    set({ sessionMode: 'retryable', answer: () => ({ data: null, error: { message: 'sign in first' } }) });
    const r = await directory.respondToRequest('req-1', 'accept');
    assert.deepEqual(r, { ok: false, error: directory.ACCOUNT_UNREACHED });
  });

  it('a real signed-in session refused "sign in" reads as unreached', async () => {
    set({ session: ACCOUNT });
    const r = await directory.fetchMyCommunityProfile();
    assert.deepEqual(r, { status: 'error', error: directory.ACCOUNT_UNREACHED });
  });

  it('any other error passes through untouched, with no session read', async () => {
    set({ sessionMode: 'reject', answer: () => ({ data: null, error: { message: 'your account is restricted' } }) });
    const r = await directory.blockMember('tok');
    assert.equal(r.ok, false);
    assert.match((r as { error: string }).error, /^Your community access is restricted/);
  });

  it('the Graduates chip goes through the same check', async () => {
    set({ sessionMode: 'reject' });
    const r = await kindsApi.fetchGraduates({});
    assert.deepEqual(r, { status: 'error', error: directory.ACCOUNT_UNREACHED });
  });

  it('ACCOUNT_UNREACHED is readableError’s own offline words and never says Sign in', () => {
    assert.equal(directory.ACCOUNT_UNREACHED, directory.readableError('network error'));
    assert.doesNotMatch(directory.ACCOUNT_UNREACHED, /\bSign in\b/);
  });

  it('every readableError(error.message) site in api.ts is wrapped', () => {
    const src = read('src/features/directory/api.ts');
    const all = src.match(/readableError\(error\.message\)/g) ?? [];
    const wrapped = src.match(/await signInChecked\(readableError\(error\.message\)\)/g) ?? [];
    assert.ok(all.length >= 16, `expected the 16 sites, saw ${all.length}`);
    assert.equal(wrapped.length, all.length);
  });

  it('every chip (the verified kinds included) maps its error through it', async () => {
    const src = read('src/features/directory/kindsApi.ts');
    const at = src.indexOf('export async function searchByChip(');
    assert.ok(at > 0);
    assert.match(src.slice(at, at + 400), /await searchOneChip\(chip, f, page\);\n\s*return out\.status === 'error' \? \{ \.\.\.out, error: await signInChecked\(out\.error\) \} : out;/);
    set({ sessionMode: 'reject' });
    const r = await kindsApi.searchByChip('employer', {});
    assert.deepEqual(r, { status: 'error', error: directory.ACCOUNT_UNREACHED });
  });
});

describe('T2-03 · a post tap whose standing read lands after the member moved on does nothing', () => {
  const src = read('src/screens/directory/forum/PostGate.tsx');
  it('"in front" is read live (a ref), from focus and the hidden-tab flag', () => {
    assert.match(src, /const inFront = useRef\(true\);\n\s*inFront\.current = focused && \(opts\.active \?\? true\);/);
  });
  it('press drops the answer when the screen is no longer in front, before go() or a popup', () => {
    const at = src.indexOf('const fresh = await fetchPostStanding();');
    assert.ok(at > 0);
    const after = src.slice(at, at + 900);
    const guard = after.indexOf('if (!inFront.current) return;');
    assert.ok(guard > 0, 'press checks inFront after the read');
    assert.ok(guard < after.indexOf('go();'), 'before go()');
    assert.ok(guard < after.indexOf('show(step'), 'before a popup');
  });
});

describe('T2-02 · the long-check recheck never outlives the thread', () => {
  const src = read('src/screens/directory/forum/ForumThreadScreen.tsx');
  it('the 8 s recheck is set only while the thread is still mounted, one at a time', () => {
    const at = src.indexOf("r.value.state === 'checking'");
    assert.ok(at > 0);
    const arm = src.slice(at, at + 700);
    assert.match(arm, /if \(recheck\.current\) clearTimeout\(recheck\.current\);/);
    assert.match(arm, /recheck\.current = onScreen\.current \? setTimeout\(\(\) => void reloadAll\(\), 8000\) : null;/);
  });
});
