/**
 * The quiet credential-slug backfill (owner 2026-11-29, next-OTA list HOLD H1:
 * "Yes, add the fix"): enrollments saved before the slug was stored get it
 * filled once per app session, so the lab menus' REQUIRED tags work without
 * the learner opening Enrollments first, and the "Couldn't check" line shows
 * only after a finished attempt still leaves a slug missing.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8').replace(/\r\n/g, '\n');
const code = (p: string) => read(p).replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

// AsyncStorage as a Map whose reads can be made to throw; supabase stubbed.
const g = globalThis as Record<string, unknown>;
const AS = new Map<string, string>();
g.__BSB_AS__ = AS;
g.__BSB_FAIL_READS__ = false;
const dataMod = (src: string) => 'data:text/javascript,' + encodeURIComponent(src);
const FAKE_AS = dataMod(`
  const s = globalThis.__BSB_AS__;
  export default {
    async getItem(k) { if (globalThis.__BSB_FAIL_READS__) throw new Error('storage read failed'); return s.has(k) ? s.get(k) : null; },
    async setItem(k, v) { s.set(k, String(v)); },
    async removeItem(k) { s.delete(k); },
    async getAllKeys() { return [...s.keys()]; },
    async multiRemove(ks) { for (const k of ks) s.delete(k); },
  };`);
const SUPABASE_STUB = dataMod(`export const supabase = {
  auth: { async getSession() { return { data: { session: null } }; } },
  async rpc() { return { data: null, error: null }; },
  from() { throw new Error('no table reads in this test'); },
};`);
registerHooks({
  resolve(specifier, context, nextResolve) {
    const short = (url: string) => ({ url, shortCircuit: true });
    if (specifier === '@react-native-async-storage/async-storage') return short(FAKE_AS);
    if (specifier.endsWith('lib/supabase')) return short(SUPABASE_STUB);
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$|\.json$/.test(specifier) && context.parentURL) {
      for (const ext of ['.ts', '.tsx']) {
        const c = new URL(specifier + ext, context.parentURL);
        if (existsSync(fileURLToPath(c))) return short(c.href);
      }
    }
    return nextResolve(specifier, context);
  },
});
g.__DEV__ = false;

const bundles = await import('../src/features/enrollment/enrolledBundlesStore.ts');
const B = await import('../src/features/enrollment/bundleSlugBackfill.ts');

const KEY = 'ape:enrolledBundles';
const saved = () => JSON.parse(AS.get(KEY) ?? 'null') as { key: string; slug?: string }[];
const fresh = () => {
  AS.clear();
  g.__BSB_FAIL_READS__ = false;
  bundles.resetLocal();
  B.clearSlugBackfillAttemptForTests();
};
const catalog = (calls: { n: number }, fail = false) => () => ({
  async fetchV3CertsStrict() {
    calls.n++;
    if (fail) throw new Error('offline');
    return [{ slug: 'cert-a', name: 'A' }, { slug: 'cert-live', name: 'Live Sound System Engineer' }];
  },
  async fetchV3ProgramsStrict() {
    if (fail) throw new Error('offline');
    return [{ slug: 'prog-a', name: 'A' }];
  },
});
const OLD = JSON.stringify([
  { key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: false },
  { key: 'program:A', kind: 'program', name: 'A', topics: [1], loaded: false },
  { key: 'cert:Unknown', kind: 'cert', name: 'Unknown', topics: [1], loaded: false },
  { key: 'subject:S', kind: 'subject', name: 'S', topics: [1], loaded: false },
]);

describe('bundle slug backfill (OTA list H1, 2026-11-29)', () => {
  it('needsSlugBackfill: only certificates / programs without a slug count', () => {
    assert.equal(B.needsSlugBackfill([{ kind: 'subject' }]), false);
    assert.equal(B.needsSlugBackfill([{ kind: 'cert', slug: 'x' }]), false);
    assert.equal(B.needsSlugBackfill([{ kind: 'program' }]), true);
  });

  it('slugMatcher matches by name within each kind, never across', () => {
    const m = B.slugMatcher([{ slug: 'c', name: 'Same' }], [{ slug: 'p', name: 'Same' }]);
    assert.equal(m('cert', 'Same'), 'c');
    assert.equal(m('program', 'Same'), 'p');
    assert.equal(m('subject', 'Same'), undefined);
    assert.equal(m('cert', 'Nope'), undefined);
  });

  it('waits for the stored read, then fills old enrollments (unknown names keep none)', async () => {
    fresh();
    AS.set(KEY, OLD);
    const calls = { n: 0 };
    await B.backfillBundleSlugs(catalog(calls));
    assert.equal(calls.n, 1);
    assert.deepEqual(saved().map((b) => [b.key, b.slug]), [
      ['cert:A', 'cert-a'],
      ['program:A', 'prog-a'],
      ['cert:Unknown', undefined],
      ['subject:S', undefined],
    ]);
    assert.equal(B.slugBackfillState(), 'done');
  });

  it('runs once per session: a second call fetches nothing more', async () => {
    fresh();
    AS.set(KEY, OLD);
    const calls = { n: 0 };
    await Promise.all([B.backfillBundleSlugs(catalog(calls)), B.backfillBundleSlugs(catalog(calls))]);
    await B.backfillBundleSlugs(catalog(calls));
    assert.equal(calls.n, 1);
  });

  it('nothing to fill → no catalog fetch, nothing written', async () => {
    fresh();
    const blob = JSON.stringify([{ key: 'cert:A', kind: 'cert', name: 'A', topics: [1], loaded: false, slug: 'a' }]);
    AS.set(KEY, blob);
    const calls = { n: 0 };
    await B.backfillBundleSlugs(catalog(calls));
    assert.equal(calls.n, 0);
    assert.equal(AS.get(KEY), blob);
  });

  it('offline: nothing written, the attempt still finishes (the line may then show)', async () => {
    fresh();
    AS.set(KEY, OLD);
    await B.backfillBundleSlugs(catalog({ n: 0 }, true));
    assert.equal(AS.get(KEY), OLD);
    assert.equal(B.slugBackfillState(), 'done');
  });

  it('an UNREADABLE store is never written over', async () => {
    fresh();
    AS.set(KEY, OLD);
    g.__BSB_FAIL_READS__ = true;
    const calls = { n: 0 };
    await B.backfillBundleSlugs(catalog(calls));
    g.__BSB_FAIL_READS__ = false;
    assert.equal(calls.n, 0);
    assert.equal(AS.get(KEY), OLD);
  });

  it('wiring: App.tsx requires it off the render path; the menus wait for it', () => {
    const app = code('App.tsx');
    assert.doesNotMatch(app, /^import .*bundleSlugBackfill/m, 'never a static import (app-start graph cap)');
    assert.match(app, /runSoon\(\(\) => \{\s*void \(require\('\.\/src\/features\/enrollment\/bundleSlugBackfill'\)/);
    const h = code('src/features/lab/requiredLabs.ts');
    assert.match(h, /if \(missingSlug && backfill === 'idle'\) void backfillBundleSlugs\(\);/);
    assert.match(h, /return missingSlug && backfill !== 'done' \? \{ kind: 'unknown', reason: 'loading' \} : marks;/);
    const s = code('src/features/enrollment/bundleSlugBackfill.ts');
    assert.match(s, /const bundles = await readBundles\(\);/, 'judges "nothing to fill" only after the read lands');
    assert.doesNotMatch(s, /^import .*v3Curriculum/m, 'the catalog is required on first use');
  });
});
