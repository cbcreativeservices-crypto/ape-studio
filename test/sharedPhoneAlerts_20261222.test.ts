/**
 * SEC-20 (must-do D100): a shared phone. Account A logged out with no
 * connection, so A's registration is still on the server; account B signs in
 * with alerts OFF. B's launch must stop A's alerts even when the server lets an
 * account release only its OWN phone.
 *
 * communityPush.ts runs for real against a small stand-in for the server's
 * push_devices table, with today's release rule and with the SEC-20 rule.
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

type World = {
  me: string;
  on: Record<string, boolean>;
  granted: boolean;
  token: string | null;
  ownerOnly: boolean;
  devices: Map<string, { user: string; token: string }>;
  calls: string[];
  failRelease: boolean;
  during: Record<string, (() => Promise<unknown>) | undefined>;
};
const g = globalThis as unknown as { __DEV__: boolean; __SP__: World };
g.__DEV__ = false;
const w = (g.__SP__ = {} as World);

const mod = (src: string) => 'data:text/javascript,' + encodeURIComponent(src);
const STUBS: Record<string, string> = {
  'react-native': mod(`export const Platform = { OS: 'ios' };`),
  'lib/supabase': mod(`const w = globalThis.__SP__;
  export const supabase = {
    auth: { async getSession() { return { data: { session: { user: { id: w.me } } } }; } },
    async rpc(fn, a) {
      w.calls.push(fn);
      const hook = w.during[fn];
      if (hook) { w.during[fn] = undefined; await hook(); }
      if (fn === 'community_notify_prefs_get') return { data: [{ push_enabled: !!w.on[w.me] }], error: null };
      if (fn === 'push_device_register') {
        w.devices.set(a.p_device_id, { user: w.me, token: a.p_token });
        return { data: true, error: null };
      }
      if (fn === 'push_device_release') {
        if (w.failRelease) return { data: null, error: { code: '08006', message: 'network' } };
        const d = w.devices.get(a.p_device_id);
        if (d && (!w.ownerOnly || d.user === w.me)) w.devices.delete(a.p_device_id);
        return { data: true, error: null };
      }
      return { data: [{}], error: null };
    },
  };`),
  'lib/getSessionSafe': mod(`export async function safeSessionResult(p) { return { result: await p, timedOut: false }; }`),
  'commercial/realAccount': mod(`export function isRealAccount(s) { return !!s?.user?.id; }`),
  'account/deviceIdentity': mod(`export async function getDeviceId() { return 'phone-1'; }`),
  'storage/localStoreRegistry': mod(`export function registerLocalStoreReset() {}`),
  './push': mod(`const w = globalThis.__SP__;
    export function getNotifications() { return { async getPermissionsAsync() { return { status: w.granted ? 'granted' : 'denied' }; } }; }
    export async function getExpoPushTokenOnly() { return w.granted ? w.token : null; }`),
  './localSchedule': mod(`export function resyncLocalNotifications() {} export async function rememberQuietWindow() { return false; }`),
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.includes('features/notifications/')) {
      for (const [tail, url] of Object.entries(STUBS)) {
        if (specifier === tail || specifier.endsWith('/' + tail.replace(/^\.\//, ''))) return { url, shortCircuit: true };
      }
    }
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
const cp = await import('../src/features/notifications/communityPush.ts');

const owner = () => w.devices.get('phone-1')?.user ?? null;
const count = (fn: string) => w.calls.filter((c) => c === fn).length;

beforeEach(() => {
  Object.assign(w, {
    me: 'B', on: { A: true, B: false }, granted: true, token: 'tok', ownerOnly: true,
    devices: new Map([['phone-1', { user: 'A', token: 'tok' }]]), calls: [], failRelease: false, during: {},
  });
  cp.resetCommunityDeviceSync();
});

describe('shared phone: the previous account’s alerts stop (SEC-20)', () => {
  it('the stand-in shows the gap: with the SEC-20 rule a plain release leaves A on the phone', async () => {
    await cp.releaseCommunityDevice();
    assert.equal(owner(), 'A');
  });

  for (const ownerOnly of [false, true]) {
    it(`alerts OFF, ${ownerOnly ? 'SEC-20' : 'today’s'} server rule: nobody is left on the phone, once per run`, async () => {
      w.ownerOnly = ownerOnly;
      await cp.syncCommunityDevice();
      assert.equal(owner(), null);
      await cp.syncCommunityDevice();
      assert.equal(count('push_device_release'), 1);
    });
  }

  it('alerts ON: the phone moves to B and stays', async () => {
    w.on.B = true;
    await cp.syncCommunityDevice();
    assert.equal(owner(), 'B');
    assert.equal(count('push_device_release'), 0);
  });

  it('no push address yet, or a failed release: tried again next time', async () => {
    w.token = null;
    await cp.syncCommunityDevice();
    assert.equal(owner(), 'A');
    w.token = 'tok';
    w.failRelease = true;
    await cp.syncCommunityDevice();
    assert.equal(owner(), 'B', 'already off A');
    w.failRelease = false;
    await cp.syncCommunityDevice();
    assert.equal(owner(), null);
  });

  it('a phone that never gets a push address (Android without Google push): three tries, then quiet until the next launch', async () => {
    w.token = null;
    for (let i = 0; i < 10; i++) await cp.syncCommunityDevice();
    assert.equal(count('push_device_release'), 3);
    assert.equal(count('community_notify_prefs_get'), 3);
    cp.resetCommunityDeviceSync();
    await cp.syncCommunityDevice();
    assert.equal(count('push_device_release'), 4);
  });

  it('no permission: waits without asking the server again, then acts once it is granted', async () => {
    w.granted = false;
    await cp.syncCommunityDevice();
    const reads = count('community_notify_prefs_get');
    await cp.syncCommunityDevice();
    assert.equal(count('community_notify_prefs_get'), reads);
    w.granted = true;
    await cp.syncCommunityDevice();
    assert.equal(owner(), null);
  });

  for (const at of ['push_device_register', 'push_device_release']) {
    it(`Settings turns alerts ON while the sync is at ${at}: B ends up registered`, async () => {
      w.during[at] = async () => {
        await cp.registerCommunityDevice();
        w.on.B = true;
      };
      await cp.syncCommunityDevice();
      await cp.syncCommunityDevice();
      assert.equal(owner(), 'B');
    });
  }
});
