/**
 * Security fixes from the 2026-12-13 audit (Comp A brief
 * Downloads/2026-12-15_FOR_CCODE_SECURITY_FIXES.zip, must-do D100).
 * Each block names its SEC id. Code-only: nothing here deploys.
 */
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (rel: string) => readFileSync(join(ROOT, rel), 'utf8').replace(/\r\n/g, '\n');

// ── SEC-16 / SEC-17: the login session on the phone ─────────────────────────
type Fail = { set?: boolean; keys?: boolean };
function loadAuthStorage(fail: Fail, plainStart: Record<string, string> = {}, keychainStart: Record<string, string> = {}) {
  const keychain = new Map<string, string>(Object.entries(keychainStart));
  const plain = new Map<string, string>(Object.entries(plainStart));
  const secure = {
    async getItemAsync(k: string) {
      return keychain.has(k) ? keychain.get(k)! : null;
    },
    async setItemAsync(k: string, v: string) {
      if (fail.set) throw new Error('keychain write');
      keychain.set(k, v);
    },
    async deleteItemAsync(k: string) {
      keychain.delete(k);
    },
  };
  const asyncStorage = {
    async getItem(k: string) {
      return plain.has(k) ? plain.get(k)! : null;
    },
    async setItem(k: string, v: string) {
      plain.set(k, v);
    },
    async removeItem(k: string) {
      plain.delete(k);
    },
    async getAllKeys() {
      if (fail.keys) throw new Error('keys unreadable');
      return [...plain.keys()];
    },
  };
  const js = ts.transpileModule(read('src/lib/authStorage.native.ts'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  const req = (spec: string) => {
    if (spec === 'expo-secure-store') return secure;
    if (spec === '@react-native-async-storage/async-storage') return { __esModule: true, default: asyncStorage };
    throw new Error(`authStorage.native imports ${spec}: add a stub`);
  };
  new Function('require', 'module', 'exports', js)(req, mod, mod.exports);
  const authStorage = mod.exports.authStorage as {
    getItem: (k: string) => Promise<string | null>;
    setItem: (k: string, v: string) => Promise<void>;
    removeItem: (k: string) => Promise<void>;
  };
  return { authStorage, keychain, plain, fail, marker: mod.exports.INSTALL_MARKER_KEY as string };
}
const KEY = 'sb-x-auth-token';
const TOKEN = JSON.stringify({ access_token: 'a', refresh_token: 'r', pad: 'x'.repeat(4000) });

describe('SEC-16 · a failed keychain write never leaves the login in plain storage', () => {
  it('the keychain refuses: nothing is written to AsyncStorage, and the call does not throw', async () => {
    const h = loadAuthStorage({ set: true }, { 'ape:deviceId': 'd' });
    await assert.doesNotReject(h.authStorage.setItem(KEY, TOKEN));
    assert.equal(h.plain.has(KEY), false);
  });
  it('an older plaintext copy is removed on the next write, whether or not the keychain accepts it', async () => {
    for (const set of [false, true]) {
      const h = loadAuthStorage({ set }, { [KEY]: 'old', 'ape:deviceId': 'd' });
      await h.authStorage.setItem(KEY, TOKEN);
      assert.equal(h.plain.has(KEY), false, `keychain ${set ? 'refused' : 'accepted'}`);
    }
  });
  it('a healthy keychain still stores and reads the session', async () => {
    const h = loadAuthStorage({}, { 'ape:deviceId': 'd' });
    await h.authStorage.setItem(KEY, TOKEN);
    assert.equal(await h.authStorage.getItem(KEY), TOKEN);
  });
});

describe('SEC-17 · a reinstalled app starts signed out on iPhone too (as Android does)', () => {
  it('fresh install (no stored keys at all) with a keychain session left over: the session is cleared', async () => {
    const h = loadAuthStorage({}, {}, { [KEY]: TOKEN });
    assert.equal(await h.authStorage.getItem(KEY), null);
    assert.equal(h.keychain.size, 0);
    assert.equal(h.plain.get(h.marker), '1');
  });
  it('an app UPDATE (keys already stored, no marker yet): the session stays', async () => {
    const h = loadAuthStorage({}, { 'ape:homeFirstOpenDone': '1' }, { [KEY]: TOKEN });
    assert.equal(await h.authStorage.getItem(KEY), TOKEN);
    assert.equal(h.plain.get(h.marker), '1');
  });
  it('the keys cannot be read: never sign anyone out on a doubt, and check again next time', async () => {
    const h = loadAuthStorage({ keys: true }, {}, { [KEY]: TOKEN });
    assert.equal(await h.authStorage.getItem(KEY), TOKEN);
    assert.equal(h.plain.has(h.marker), false);
  });
  it('once checked, a later empty-looking store never purges (the marker is kept)', async () => {
    const h = loadAuthStorage({}, { 'apeInstall:checked': '1' }, { [KEY]: TOKEN });
    assert.equal(await h.authStorage.getItem(KEY), TOKEN);
  });
  it('the marker sits outside ape:*, so the account wipes never remove it', async () => {
    const h = loadAuthStorage({});
    assert.ok(!h.marker.startsWith('ape:'));
  });
});

// ── SEC-22: the employer-site probe re-checks every redirect hop ─────────────
describe('SEC-22 · isPublicAddress refuses every inside address', async () => {
  const { registerHooks } = await import('node:module');
  registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.startsWith('.') && !/\.[cm]?[jt]s$/.test(specifier)) {
        const candidate = new URL(specifier + '.ts', context.parentURL);
        if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
      }
      return nextResolve(specifier, context);
    },
  });
  const { isPublicAddress } = await import('../web/lib/publicHostname.ts');
  for (const ip of ['93.184.216.34', '8.8.8.8', '1.1.1.1', '2606:4700:4700::1111', '2a00:1450:4001:80b::200e', '::ffff:8.8.8.8']) {
    it(`public: ${ip}`, () => assert.equal(isPublicAddress(ip), true));
  }
  for (const ip of [
    '127.0.0.1', '10.1.2.3', '172.16.0.1', '172.31.255.255', '192.168.1.1', '169.254.169.254', '100.64.0.1',
    '0.0.0.0', '224.0.0.1', '255.255.255.255', '192.0.2.5', '198.18.0.1', '203.0.113.9', '999.1.1.1',
    '::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1', 'ff02::1', '::ffff:127.0.0.1', '::ffff:10.0.0.1',
    '64:ff9b::a00:1', '2001:db8::1', 'not-an-ip', '',
  ]) {
    it(`refused: ${ip || '(empty)'}`, () => assert.equal(isPublicAddress(ip), false));
  }
});

describe('SEC-22 · the probe follows redirects by hand, re-checking each host', () => {
  const src = read('web/app/api/employers/apply/route.ts');
  const probe = src.slice(src.indexOf('async function probe('), src.indexOf('/**\n * Ask the edge function'));
  it('never lets fetch follow redirects on its own', () => {
    assert.doesNotMatch(probe, /redirect: "follow"/);
    assert.match(probe, /redirect: "manual"/);
  });
  it('each hop: host text check, then a DNS lookup whose every address must be public, BEFORE the fetch', () => {
    const host = probe.indexOf('isPublicHostname(host)');
    const look = probe.indexOf('await lookup(host, { all: true })');
    const pub = probe.indexOf('addrs.every((a) => isPublicAddress(a.address))');
    const fetchAt = probe.indexOf('res = await fetch(url');
    assert.ok(host > 0 && host < look && look < pub && pub < fetchAt);
  });
  it('the hop count is bounded and only http(s) redirects are taken', () => {
    assert.match(src, /const MAX_REDIRECTS = 3;/);
    assert.match(probe, /if \(to\.protocol !== "https:" && to\.protocol !== "http:"\) break;/);
  });
  it('a bare DNS error from the lookup still reads as "does not resolve"', () => {
    assert.match(probe, /err\?\.cause\?\.code \?\? err\?\.code/);
  });
});

// ── 2026-12-20 deploy: the live copies held forum work the repo had lost ─────
describe('deployed functions keep the live forum work (added on the server 2026-11-01/02)', () => {
  it('community-flag-digest still sends the Forum section, even with nobody flagged', () => {
    const s = read('supabase/functions/community-flag-digest/index.ts');
    assert.match(s, /function forumSection\(/);
    assert.match(s, /if \(people\.length === 0 && !forum\) return/);
    assert.match(s, /\$\{flagsPart\}\$\{forumPart\}/);
  });
  it('employer-verified-email still names all four verified kinds', () => {
    const s = read('supabase/functions/employer-verified-email/email.ts');
    for (const k of ['employer', 'company', 'institution', 'instructor']) assert.ok(s.includes(`${k}: "${k}"`), k);
  });
});
