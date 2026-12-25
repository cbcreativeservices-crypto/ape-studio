/**
 * Owner 2026-12-24 ("Use all three"): an Android build with no Google push
 * setup says alerts do not work there yet, instead of blaming the connection
 * or the permission. Real push.ts against a stand-in for expo-notifications.
 * The third line is the Tube lab's NO SCREEN GRID.
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

type World = { os: string; status: string; error: Error | null };
const g = globalThis as unknown as { __DEV__: boolean; __AW__: World; require: (id: string) => unknown };
g.__DEV__ = false;
const w = (g.__AW__ = { os: 'android', status: 'granted', error: null });

const mod = (src: string) => 'data:text/javascript,' + encodeURIComponent(src);
const STUBS: Record<string, string> = {
  'react-native': mod(`export const Platform = { get OS() { return globalThis.__AW__.os; } };`),
  'expo-constants': mod(`export default { expoConfig: { extra: { eas: { projectId: 'p' } } } };`),
  '../../config/communityVisible': mod(`export const COMMUNITY_VISIBLE = true;`),
  '../../lib/supabase': mod(`export const supabase = { auth: { async getSession() { return { data: { session: { user: { id: "a" } } } }; } }, from: () => ({ update: () => ({ eq: () => ({ select: async () => ({ data: [{ user_id: 'u' }], error: null }) }) }) }) };`),
  '../../lib/getSessionSafe': mod(`export async function safeSessionResult(p) { return { result: await p, timedOut: false }; }`),
  '../account/appUserIdMemo': mod(`export async function sharedAppUserId() { return 'u'; }`),
  './weeklyConcept': mod(`export function payloadFromUnknown() { return null; }`),
  '../settings/lowLight': mod(`export function getLowLight() { return false; } export function isLowLightUnreadable() { return false; }`),
};
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (context.parentURL?.includes('features/notifications/push') && STUBS[specifier]) {
      return { url: STUBS[specifier], shortCircuit: true };
    }
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) {
      const candidate = new URL(specifier + '.ts', context.parentURL);
      if (existsSync(fileURLToPath(candidate))) return { url: candidate.href, shortCircuit: true };
    }
    return nextResolve(specifier, context);
  },
});
g.require = (id) => {
  if (id === 'expo-modules-core') return { requireOptionalNativeModule: () => ({}) };
  if (id === 'expo-notifications') {
    return {
      AndroidImportance: { DEFAULT: 3, HIGH: 4 },
      setNotificationHandler() {},
      async setNotificationChannelAsync() {},
      async getPermissionsAsync() { return { status: w.status }; },
      async requestPermissionsAsync() { return { status: w.status }; },
      async getExpoPushTokenAsync() {
        if (w.error) throw w.error;
        return { data: 'ExponentPushToken[x]' };
      },
    };
  }
  throw new Error(`unexpected require ${id}`);
};
const push = await import('../src/features/notifications/push.ts');
const { COMMUNITY_COPY } = await import('../src/features/notifications/communityRules.ts');
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

const NO_SETUP = new Error('Unable to get Firebase Messaging instance. Did you configure `googleServicesFile` path in app config? : Default FirebaseApp is not initialized in this process');
const OFFLINE = new Error('Error encountered while fetching Expo token: TypeError: Network request failed.');

beforeEach(async () => {
  Object.assign(w, { os: 'android', status: 'granted', error: null });
  await push.registerAndSavePushTokenChecked(); // starts each test from "not known"
  assert.equal(push.androidPushNotSetUp(), false);
});

describe('which reason the alert switches give', () => {
  for (const [name, ask] of [
    ['member alerts', () => push.getExpoPushTokenOnly()],
    ['weekly concepts', () => push.registerAndSavePushTokenChecked()],
  ] as const) {
    it(`${name}: Android with no Google setup is known`, async () => {
      w.error = NO_SETUP;
      await ask();
      assert.equal(push.androidPushNotSetUp(), true);
    });
    it(`${name}: a lost connection keeps the connection message`, async () => {
      w.error = OFFLINE;
      await ask();
      assert.equal(push.androidPushNotSetUp(), false);
    });
    it(`${name}: iPhone never says Android`, async () => {
      w.os = 'ios';
      w.error = NO_SETUP;
      await ask();
      assert.equal(push.androidPushNotSetUp(), false);
    });
  }
  it('weekly concepts: a refused permission is told as the permission, even after the setup error', async () => {
    w.error = NO_SETUP;
    await push.getExpoPushTokenOnly();
    w.status = 'denied';
    assert.deepEqual(await push.registerAndSavePushTokenChecked(), { token: null, saved: false });
    assert.equal(push.androidPushNotSetUp(), false);
  });
  it('the words matched are the installed library’s own', () => {
    assert.match(
      read('node_modules/expo-notifications/android/src/main/java/expo/modules/notifications/tokens/PushTokenModule.kt'),
      /"Unable to get Firebase Messaging instance/,
    );
  });
});

describe('the three approved lines, word for word', () => {
  it('member alerts', () => {
    assert.equal(COMMUNITY_COPY.androidNotYet, 'Alerts for messages and contact requests don’t work on Android phones yet. Nothing was changed.');
    assert.match(read('src/features/notifications/CommunityNotifySection.tsx'), /androidPushNotSetUp\(\) \? C\.androidNotYet : C\.registerFailed/);
  });
  it('weekly concepts', () => {
    assert.match(
      read('src/screens/settings/SettingsScreen.tsx'),
      /androidPushNotSetUp\(\)\s*\? 'Weekly concepts are saved, but they can’t be delivered to Android phones yet\.'\s*: 'Weekly concepts are saved\. To receive them, allow notifications/,
    );
  });
  it('Tube lab, no screen grid', () => {
    const s = read('src/screens/lab/tube/VacuumTubeLabScreen.tsx');
    assert.ok(s.includes("'NO SCREEN GRID — a triode again: the plate still pulls the electrons across, but its pull reaches back to the control grid and limits gain. The screen grid shields the control grid from the plate.'"));
    assert.doesNotMatch(s, /electrons crawl/);
  });
});
